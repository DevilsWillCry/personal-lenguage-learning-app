import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { and, asc, eq, gte, inArray, lt, lte, sql, type SQL } from "drizzle-orm";
import {
  difficultyOf, lemmatize, MAX_READING_CHARS, READING_LENGTHS, ReadingInput, ReadingListQuery, ReadingProgressInput,
  tokenize, type ActivityExercise, type ItemStatus, type ReadingActivities, type ReadingDetail, type ReadingSummary,
} from "@lla/shared";
import type { AppEnv } from "../app";
import { creditedSeconds, MAX_READING_SECONDS } from "../db/activity";
import { getDb, type DB } from "../db/client";
import { activityLog, examples, exercises, lexicalItems, readingProgress, readings, skillEstimates } from "../db/schema";
import { buildClozeExercises } from "./cloze";
import { TOP_LEMMAS } from "./frequency.generated";

export const readingRoutes = new Hono<AppEnv>();

export const READING_DONE_ACTIVITY = "reading_done";

type ReadingRow = typeof readings.$inferSelect;
type ExerciseRow = typeof exercises.$inferSelect;

const db = (c: { env: AppEnv["Bindings"] }) => getDb(c.env);

let rankMap: Map<string, number> | undefined;
/** Lemma -> rank for the bundled top-3000 list, built once per isolate (O(1) lookups in `difficultyOf`). */
function frequencyRank(): Map<string, number> {
  rankMap ??= new Map(TOP_LEMMAS.split("\n").map((l, i) => [l, i + 1]));
  return rankMap;
}

const summary = (r: ReadingRow, status: ReadingSummary["status"] | null | undefined): ReadingSummary => ({
  id: r.id, title: r.title, cefr: r.cefr, topic: r.topic, wordCount: r.wordCount, difficulty: r.difficulty,
  sourceKind: r.sourceKind, status: status ?? "unread",
});

async function findReading(db: DB, id: string): Promise<ReadingRow | undefined> {
  const [r] = await db.select().from(readings).where(eq(readings.id, id)).limit(1);
  return r;
}

readingRoutes.get("/", async (c) => {
  const parsed = ReadingListQuery.safeParse(c.req.query());
  if (!parsed.success) return c.json({ message: "Invalid query", issues: parsed.error.issues }, 400);
  const q = parsed.data;
  const where: SQL[] = [];
  if (q.cefr) where.push(eq(readings.cefr, q.cefr));
  if (q.topic) where.push(eq(readings.topic, q.topic));
  if (q.sourceKind) where.push(eq(readings.sourceKind, q.sourceKind));
  if (q.maxDifficulty !== undefined) where.push(lte(readings.difficulty, q.maxDifficulty));
  if (q.length === "short") where.push(lt(readings.wordCount, READING_LENGTHS.short));
  if (q.length === "medium") where.push(gte(readings.wordCount, READING_LENGTHS.short), lt(readings.wordCount, READING_LENGTHS.medium));
  if (q.length === "long") where.push(gte(readings.wordCount, READING_LENGTHS.medium));
  const rows = await db(c).select({ r: readings, status: readingProgress.status })
    .from(readings)
    .leftJoin(readingProgress, eq(readingProgress.readingId, readings.id))
    .where(and(...where))
    .orderBy(asc(readings.cefr), asc(readings.title))
    .limit(500);
  return c.json(rows.map(({ r, status }) => summary(r, status)));
});

const TOO_LONG = { message: "Text too long (max 60,000 characters)" };
/** Raw request cap: room for 60,000 characters JSON-escaped (up to ~6 bytes each in UTF-8/escapes), far below Worker limits. */
const READING_BODY_BYTES = 512 * 1024;
const SMALL_BODY_BYTES = 64 * 1024;

readingRoutes.post("/", bodyLimit({ maxSize: READING_BODY_BYTES, onError: (c) => c.json(TOO_LONG, 413) }), async (c) => {
  const body = await c.req.json().catch(() => undefined);
  // Checked before validation so an oversized paste gets its own status and message.
  if (typeof (body as { body?: unknown } | undefined)?.body === "string" && (body as { body: string }).body.length > MAX_READING_CHARS) {
    return c.json(TOO_LONG, 413);
  }
  const parsed = ReadingInput.safeParse(body);
  if (!parsed.success) return c.json({ message: "Invalid input", issues: parsed.error.issues }, 400);
  const input = parsed.data;
  const d = db(c);
  let cefr = input.cefr;
  if (!cefr) {
    // Without a declared level, file it at the current reading estimate.
    const [est] = await d.select({ cefr: skillEstimates.cefr }).from(skillEstimates).where(eq(skillEstimates.skill, "reading")).limit(1);
    cefr = est?.cefr ?? "B1";
  }
  const [row] = await d.insert(readings).values({
    title: input.title, body: input.body, cefr, topic: input.topic,
    wordCount: tokenize(input.body).filter((t) => t.isWord).length,
    difficulty: difficultyOf(input.body, frequencyRank()),
    sourceKind: "user", sourceUrl: input.sourceUrl ?? null, license: input.license ?? null,
  }).returning();
  return c.json(summary(row!, "unread"), 201);
});

readingRoutes.get("/:id", async (c) => {
  const d = db(c);
  const r = await findReading(d, c.req.param("id"));
  if (!r) return c.json({ message: "Reading not found" }, 404);
  const inText = [...new Set(tokenize(r.body).filter((t) => t.isWord).map((t) => lemmatize(t.text)))];
  // The lemma set goes in as one JSON parameter (D1 allows 100 bound params): only matching items are read.
  const [[progress], items] = await d.batch([
    d.select().from(readingProgress).where(eq(readingProgress.readingId, r.id)).limit(1),
    d.select({ lemma: lexicalItems.lemma, status: lexicalItems.status }).from(lexicalItems)
      .where(sql`${lexicalItems.lemma} IN (SELECT value FROM json_each(${JSON.stringify(inText)}))`),
  ]);
  const knownLemmas: Record<string, ItemStatus> = {};
  for (const it of items) knownLemmas[it.lemma] = it.status;
  const body: ReadingDetail = {
    reading: {
      ...summary(r, progress?.status), body: r.body, pedagogicalGoal: r.pedagogicalGoal, sourceUrl: r.sourceUrl,
      license: r.license, author: r.author,
    },
    progress: { status: progress?.status ?? "unread", position: progress?.position ?? 0 },
    knownLemmas,
  };
  return c.json(body);
});

readingRoutes.put("/:id/progress", bodyLimit({ maxSize: SMALL_BODY_BYTES, onError: (c) => c.json({ message: "Request body too large" }, 413) }), async (c) => {
  const parsed = ReadingProgressInput.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ message: "Invalid input", issues: parsed.error.issues }, 400);
  const d = db(c);
  const r = await findReading(d, c.req.param("id"));
  if (!r) return c.json({ message: "Reading not found" }, 404);
  const { status, position, durationMs } = parsed.data;
  const now = new Date();
  const finishedAt = status === "done" ? now : null;
  const [prev] = await d.select({ status: readingProgress.status }).from(readingProgress).where(eq(readingProgress.readingId, r.id)).limit(1);
  const upsert = d.insert(readingProgress).values({ readingId: r.id, status, position, finishedAt })
    .onConflictDoUpdate({ target: readingProgress.readingId, set: { status, position, finishedAt } });
  if (status === "done" && prev?.status !== "done") {
    // Becoming done is the reading's completed activity: log its study time with the progress write.
    await d.batch([upsert, d.insert(activityLog).values({
      module: "reading", activityType: READING_DONE_ACTIVITY, refId: r.id,
      durationS: creditedSeconds(durationMs, MAX_READING_SECONDS), createdAt: now,
    })]);
  } else {
    await upsert;
  }
  return c.json({ status, position });
});

const SUMMARY_PROMPT = "Summarise the text in your own words in 3–4 sentences.";
const clozeId = (readingId: string, itemId: string) => `exercise:cloze:${readingId}:${itemId}`;
const summaryId = (readingId: string) => `exercise:summary:${readingId}`;

function toActivity(e: ExerciseRow): ActivityExercise {
  const p = e.prompt as { text: string; kind?: string; options?: string[] };
  return { id: e.id, type: e.type, kind: p.kind ?? e.type, text: p.text, options: p.options ?? null };
}

/**
 * Seeded questions and open question, a summary task, and template clozes built from the sentences that hold the
 * items saved from this reading. Clozes and the summary are persisted (`origin: template`) so attempts can point at them.
 */
readingRoutes.get("/:id/activities", async (c) => {
  const d = db(c);
  const r = await findReading(d, c.req.param("id"));
  if (!r) return c.json({ message: "Reading not found" }, 404);

  const saved = await d.selectDistinct({ itemId: lexicalItems.id, lemma: lexicalItems.lemma })
    .from(examples)
    .innerJoin(lexicalItems, eq(lexicalItems.id, examples.itemId))
    .where(and(eq(examples.sourceType, "reading"), eq(examples.sourceId, r.id)))
    .orderBy(asc(lexicalItems.createdAt), asc(lexicalItems.id))
    .limit(200);
  const clozes = buildClozeExercises(r.body, saved);

  const template = [
    d.insert(exercises).values({
      id: summaryId(r.id), type: "open_q", targetType: "reading", targetId: r.id, cefr: r.cefr,
      prompt: { text: SUMMARY_PROMPT, kind: "summary" }, answer: { accepted: [] }, origin: "template", validated: true,
    }).onConflictDoNothing(),
    // Never rewritten once created: attempts point at the exercise as it was answered.
    ...clozes.map((cz) =>
      d.insert(exercises).values({
        id: clozeId(r.id, cz.itemId), type: "cloze", targetType: "reading", targetId: r.id, cefr: r.cefr,
        prompt: { text: cz.blanked, kind: "cloze" },
        answer: { accepted: cz.accepted, itemId: cz.itemId, explanation: `From the text: "${cz.sentence}"` },
        origin: "template", validated: true,
      }).onConflictDoNothing()),
  ];
  await d.batch(template as [(typeof template)[number], ...typeof template]);

  const rows = await d.select().from(exercises)
    .where(and(eq(exercises.targetType, "reading"), eq(exercises.targetId, r.id), inArray(exercises.type, ["comprehension_q", "open_q", "cloze"])))
    .orderBy(asc(exercises.id))
    .limit(500);
  const byId = new Map(rows.map((e) => [e.id, e]));
  const body: ReadingActivities = {
    questions: rows.filter((e) => e.type === "comprehension_q").map(toActivity),
    openQuestion: rows.filter((e) => e.type === "open_q" && e.id !== summaryId(r.id)).map(toActivity)[0] ?? null,
    summary: toActivity(byId.get(summaryId(r.id))!),
    // Only clozes for items currently saved from this reading, in save order.
    clozes: clozes.map((cz) => byId.get(clozeId(r.id, cz.itemId))).filter((e): e is ExerciseRow => !!e).map(toActivity),
  };
  return c.json(body);
});
