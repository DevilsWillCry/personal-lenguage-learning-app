import { Hono } from "hono";
import { and, eq, isNull, sql } from "drizzle-orm";
import { AssessmentAnswersInput, type AssessmentResults, type AssessmentSummary } from "@lla/shared";
import type { AppEnv } from "../app";
import { getDb, type DB } from "../db/client";
import { defaultProfileStatements } from "../db/profile";
import { assessmentAnswers, assessmentItems, assessments, skillEstimateHistory, skillEstimates } from "../db/schema";
import { errorEventInsert } from "../errors/record";
import { gradeAnswer, InvalidAnswerError, loadAnswers, loadBank, nextBlock, scoreAssessment } from "./flow";

export const assessmentRoutes = new Hono<AppEnv>();

async function findAssessment(db: DB, id: string) {
  const [a] = await db.select().from(assessments).where(eq(assessments.id, id)).limit(1);
  return a;
}

const summary = (a: typeof assessments.$inferSelect): AssessmentSummary => ({
  id: a.id,
  startedAt: a.startedAt.toISOString(),
  finishedAt: a.finishedAt?.toISOString() ?? null,
  results: (a.results as AssessmentResults | null) ?? null,
});

assessmentRoutes.post("/", async (c) => {
  const db = getDb(c.env);
  const [bank] = await db.select({ n: sql<number>`count(*)` }).from(assessmentItems);
  if (!bank?.n) return c.json({ message: "Assessment bank is empty: run the seed first" }, 503);
  const [row] = await db.insert(assessments).values({ kind: "placement", startedAt: new Date() }).returning({ id: assessments.id });
  return c.json({ id: row!.id }, 201);
});

assessmentRoutes.get("/:id", async (c) => {
  const a = await findAssessment(getDb(c.env), c.req.param("id"));
  return a ? c.json(summary(a)) : c.json({ message: "Assessment not found" }, 404);
});

assessmentRoutes.get("/:id/next", async (c) => {
  const db = getDb(c.env);
  const a = await findAssessment(db, c.req.param("id"));
  if (!a) return c.json({ message: "Assessment not found" }, 404);
  if (a.finishedAt) return c.json({ step: "done", progress: 1 });
  const [bank, answers] = await Promise.all([loadBank(db), loadAnswers(db, a.id)]);
  return c.json(nextBlock(bank, answers));
});

assessmentRoutes.post("/:id/answers", async (c) => {
  const parsed = AssessmentAnswersInput.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ message: "Invalid input", issues: parsed.error.issues }, 400);
  const db = getDb(c.env);
  const a = await findAssessment(db, c.req.param("id"));
  if (!a) return c.json({ message: "Assessment not found" }, 404);
  if (a.finishedAt) return c.json({ message: "Assessment already finished" }, 409);

  const bank = new Map((await loadBank(db)).map((i) => [i.id, i]));
  let graded;
  try {
    graded = parsed.data.answers.map((ans) => ({ itemId: ans.itemId, ...gradeAnswer(bank.get(ans.itemId), ans.response) }));
  } catch (err) {
    if (err instanceof InvalidAnswerError) return c.json({ message: err.message }, 400);
    throw err;
  }
  // Re-answering an item replaces the previous answer (the client may resend a block).
  const writes = graded.map((g) =>
    db.insert(assessmentAnswers)
      .values({ assessmentId: a.id, itemId: g.itemId, response: g.response, correct: g.correct })
      .onConflictDoUpdate({ target: [assessmentAnswers.assessmentId, assessmentAnswers.itemId], set: { response: g.response, correct: g.correct } }),
  );
  await db.batch(writes as [(typeof writes)[number], ...typeof writes]);
  // No correctness in the response: feedback only comes with the results.
  return c.json({ saved: graded.length });
});

assessmentRoutes.post("/:id/finish", async (c) => {
  const db = getDb(c.env);
  const a = await findAssessment(db, c.req.param("id"));
  if (!a) return c.json({ message: "Assessment not found" }, 404);
  if (a.finishedAt) return c.json(a.results as AssessmentResults);

  const [bank, answers] = await Promise.all([loadBank(db), loadAnswers(db, a.id)]);
  if (nextBlock(bank, answers).step !== "done") return c.json({ message: "Assessment is not complete" }, 409);
  const { results, grammarMisses } = scoreAssessment(bank, answers);

  const now = new Date();
  const skills = [
    { skill: "vocabulary" as const, ...results.vocabulary },
    { skill: "grammar" as const, ...results.grammar },
    { skill: "reading" as const, ...results.reading },
  ];
  // One transaction: the 4 unassessed skills are only created if missing (never changed).
  await db.batch([
    db.update(assessments).set({ finishedAt: now, results }).where(and(eq(assessments.id, a.id), isNull(assessments.finishedAt))),
    ...defaultProfileStatements(db, now),
    ...skills.map((s) =>
      db.update(skillEstimates)
        .set({ cefr: s.cefr, score: s.score, confidence: "medium", source: "assessment", updatedAt: now })
        .where(eq(skillEstimates.skill, s.skill)),
    ),
    db.insert(skillEstimateHistory).values(
      skills.map((s) => ({ skill: s.skill, cefr: s.cefr, score: s.score, confidence: "medium" as const, source: "assessment" as const, createdAt: now })),
    ),
    ...grammarMisses.map((m) =>
      errorEventInsert(db, {
        skill: "grammar", errorTag: m.errorTag, targetType: "assessment_item", targetId: m.itemId,
        sourceType: "assessment", sourceId: a.id, snippet: m.snippet, correction: m.correction,
      }),
    ),
  ]);
  return c.json(results);
});
