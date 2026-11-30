import { Hono } from "hono";
import { and, asc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import {
  ContentSlug, GRAMMAR_CATEGORIES, GrammarListQuery, type ComparisonDetail, type ComparisonPair, type ComparisonSummary,
  type GrammarDetail, type GrammarExerciseView, type GrammarIndex,
} from "@lla/shared";
import type { AppEnv } from "../app";
import { cardStateToRow } from "../db/cards";
import { getDb } from "../db/client";
import {
  commonMistakes, comparisons, exerciseAttempts, exercises, grammarExamples, grammarTopics, srsCards,
} from "../db/schema";
import { newCardState } from "../domain/srs";

export const grammarRoutes = new Hono<AppEnv>();
export const comparisonRoutes = new Hono<AppEnv>();

/** Accuracy looks at each topic's latest PER_TOPIC graded attempts, never older than ACCURACY_WINDOW_MS. */
const PER_TOPIC = 10;
const ACCURACY_WINDOW_MS = 30 * 24 * 3600 * 1000;
/** `since` is a number computed here, never user input. */
export const accuracySql = (since: number) => `
  SELECT topic_id AS topicId, SUM(ok) AS correct, COUNT(*) AS n FROM (
    SELECT e.target_id AS topic_id, a.is_correct AS ok,
      ROW_NUMBER() OVER (PARTITION BY e.target_id ORDER BY a.created_at DESC) AS rn
    FROM exercise_attempts a INDEXED BY exercise_attempts_created_idx JOIN exercises e ON e.id = a.exercise_id
    WHERE a.created_at > ${Math.trunc(since)} AND a.is_correct IS NOT NULL AND e.target_type = 'topic'
  ) WHERE rn <= ${PER_TOPIC} GROUP BY topic_id`;
const bad = (c: { json: (b: unknown, s: 400) => Response }, issues: unknown) => c.json({ message: "Invalid input", issues }, 400);

grammarRoutes.get("/", async (c) => {
  const q = GrammarListQuery.safeParse(c.req.query());
  if (!q.success) return bad(c, q.error.issues);
  const db = getDb(c.env);
  const where = [q.data.category && eq(grammarTopics.category, q.data.category), q.data.cefr && eq(grammarTopics.cefr, q.data.cefr)]
    .filter((x): x is NonNullable<typeof x> => !!x);
  const since = Date.now() - ACCURACY_WINDOW_MS;
  const [topics, cards] = await db.batch([
    db.select({ id: grammarTopics.id, slug: grammarTopics.slug, title: grammarTopics.title, category: grammarTopics.category, cefr: grammarTopics.cefr })
      .from(grammarTopics).where(and(...where)).orderBy(asc(grammarTopics.order), asc(grammarTopics.slug)),
    db.select({ topicId: srsCards.grammarTopicId }).from(srsCards).where(and(eq(srsCards.cardType, "grammar_cloze"), isNotNull(srsCards.grammarTopicId))),
  ]);
  // The created_at index bounds the scan to the window; ROW_NUMBER keeps a busy topic from crowding out the others.
  const stats = await db.all<{ topicId: string; correct: number; n: number }>(sql.raw(accuracySql(since)));
  const inSrs = new Set(cards.map((r) => r.topicId));
  const recent = new Map(stats.map((r) => [r.topicId, r.correct / r.n]));
  const body: GrammarIndex = {
    categories: GRAMMAR_CATEGORIES.flatMap((category) => {
      const rows = topics.filter((t) => t.category === category);
      if (q.data.category ? category !== q.data.category : rows.length === 0) return [];
      return [{
        category,
        topics: rows.map((t) => {
          const r = recent.get(t.id);
          return { slug: t.slug, title: t.title, cefr: t.cefr, inSrs: inSrs.has(t.id), accuracy: r ?? null };
        }),
      }];
    }),
  };
  return c.json(body);
});

type Prompt = { text: string; instruction?: string; words?: string[] };

grammarRoutes.get("/:slug", async (c) => {
  const slug = ContentSlug.safeParse(c.req.param("slug"));
  if (!slug.success) return bad(c, slug.error.issues);
  const db = getDb(c.env);
  const [t] = await db.select().from(grammarTopics).where(eq(grammarTopics.slug, slug.data)).limit(1);
  if (!t) return c.json({ message: "Topic not found" }, 404);
  const [examples, mistakes, exRows, cards] = await db.batch([
    db.select().from(grammarExamples).where(eq(grammarExamples.topicId, t.id)).orderBy(sql`rowid`),
    db.select().from(commonMistakes).where(and(eq(commonMistakes.targetType, "grammar_topic"), eq(commonMistakes.targetId, t.id))).orderBy(sql`rowid`),
    // Explicit columns: `answer` (accepted answers) must never leave the server.
    db.select({ id: exercises.id, type: exercises.type, prompt: exercises.prompt }).from(exercises)
      .where(and(eq(exercises.targetType, "topic"), eq(exercises.targetId, t.id))).orderBy(sql`rowid`),
    db.select({ id: srsCards.id }).from(srsCards).where(and(eq(srsCards.grammarTopicId, t.id), eq(srsCards.cardType, "grammar_cloze"))).limit(1),
  ]);
  const view = (e: (typeof exRows)[number]): GrammarExerciseView => {
    const p = e.prompt as Prompt;
    return { id: e.id, type: e.type, text: p.text, instruction: p.instruction ?? null, words: p.words ?? null };
  };
  const free = exRows.find((e) => e.type === "free_production");
  const body: GrammarDetail = {
    topic: {
      slug: t.slug, title: t.title, category: t.category, cefr: t.cefr, explanationMd: t.explanationMd,
      structureMd: t.structureMd, contrastsMd: t.contrastsMd, situationsMd: t.situationsMd,
    },
    examples: examples.map((e) => ({ id: e.id, sentenceEn: e.sentenceEn, translationEs: e.translationEs, contextLabel: e.contextLabel })),
    mistakes: mistakes.map((m) => ({ id: m.id, wrong: m.wrong, right: m.right, explanation: m.explanation })),
    exercises: exRows.filter((e) => e.type !== "free_production").map(view),
    freeProduction: free ? { id: free.id, text: (free.prompt as Prompt).text } : null,
    inSrs: cards.length > 0,
  };
  return c.json(body);
});

grammarRoutes.post("/:slug/srs", async (c) => {
  const slug = ContentSlug.safeParse(c.req.param("slug"));
  if (!slug.success) return bad(c, slug.error.issues);
  const db = getDb(c.env);
  const [t] = await db.select({ id: grammarTopics.id }).from(grammarTopics).where(eq(grammarTopics.slug, slug.data)).limit(1);
  if (!t) return c.json({ message: "Topic not found" }, 404);
  // The unique (topic, card type) index makes this idempotent even under concurrent requests.
  const created = await db.insert(srsCards)
    .values({ grammarTopicId: t.id, cardType: "grammar_cloze", ...cardStateToRow(newCardState(new Date())) })
    .onConflictDoNothing().returning({ id: srsCards.id });
  return c.json({ created: created.length > 0 }, created.length > 0 ? 201 : 200);
});

comparisonRoutes.get("/", async (c) => {
  const rows = await getDb(c.env).select({ slug: comparisons.slug, a: comparisons.a, b: comparisons.b }).from(comparisons).orderBy(asc(comparisons.slug));
  return c.json(rows satisfies ComparisonSummary[]);
});

comparisonRoutes.get("/:slug", async (c) => {
  const slug = ContentSlug.safeParse(c.req.param("slug"));
  if (!slug.success) return bad(c, slug.error.issues);
  const db = getDb(c.env);
  const [cmp] = await db.select().from(comparisons).where(eq(comparisons.slug, slug.data)).limit(1);
  if (!cmp) return c.json({ message: "Comparison not found" }, 404);
  const ids = (cmp.topicIds as string[] | null) ?? [];
  const topics = ids.length
    ? await db.select({ slug: grammarTopics.slug, title: grammarTopics.title }).from(grammarTopics).where(inArray(grammarTopics.id, ids)).orderBy(asc(grammarTopics.slug))
    : [];
  const body: ComparisonDetail = {
    slug: cmp.slug, a: cmp.a, b: cmp.b, explanationMd: cmp.explanationMd, pairs: (cmp.examples as ComparisonPair[] | null) ?? [], topics,
  };
  return c.json(body);
});
