import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { eq, sql } from "drizzle-orm";
import {
  ERROR_TAGS, ExerciseAttemptInput, gradeTypedAnswer, normalizeAnswer, type AttemptResult, type ErrorTag, type Skill,
} from "@lla/shared";
import type { AppEnv } from "../app";
import { creditedSeconds, MAX_ANSWER_SECONDS } from "../db/activity";
import { getDb, type DB } from "../db/client";
import { defaultProfileStatements } from "../db/profile";
import { activityLog, exerciseAttempts, exercises, lexicalItems, skillEstimates } from "../db/schema";
import { updateSkillScore } from "../domain/skills";
import { errorEventInsert } from "../errors/record";
import { refreshItemStatus } from "../vocab/status";

export const exerciseRoutes = new Hono<AppEnv>();

type ExerciseRow = typeof exercises.$inferSelect;
type BatchItem = Parameters<DB["batch"]>[0][number];
type Prompt = { text: string; options?: string[] };
/** Exercise `answer` JSON: accepted answers plus optional feedback, error tag and the item a cloze verifies. */
type Answer = { accepted: string[]; explanation?: string; errorTag?: string; itemId?: string };

/** The skill an attempt trains follows the exercise target (reading questions/clozes, grammar topics, items). */
const SKILL_BY_TARGET: Record<ExerciseRow["targetType"], Skill> = { reading: "reading", topic: "grammar", item: "vocabulary" };
/** activity_log module of an attempt, by exercise target. */
const MODULE_BY_TARGET: Record<ExerciseRow["targetType"], string> = { reading: "reading", topic: "grammar", item: "vocab" };
export const EXERCISE_ACTIVITY = "exercise";
const SELF_ASSESSED = new Set<string>(["open_q", "free_production"]);
/** Exercises that test an exact form: no typo tolerance (the wrong inflection must fail). */
const EXACT_FORM = new Set<string>(["cloze", "transform", "reorder"]);

/** null = self-assessed. Choices and exact-form exercises need a normalized exact match; free typed answers allow typos. */
export function gradeExercise(e: ExerciseRow, response: string): boolean | null {
  const { accepted } = e.answer as Answer;
  if (SELF_ASSESSED.has(e.type) || accepted.length === 0) return null;
  if ((e.prompt as Prompt).options || EXACT_FORM.has(e.type)) {
    const given = normalizeAnswer(response);
    return given !== "" && accepted.some((a) => normalizeAnswer(a) === given);
  }
  return gradeTypedAnswer(accepted, response).correct;
}

const MAX_ATTEMPT_BYTES = 64 * 1024;

exerciseRoutes.post("/:id/attempt", bodyLimit({ maxSize: MAX_ATTEMPT_BYTES, onError: (c) => c.json({ message: "Request body too large" }, 413) }), async (c) => {
  const parsed = ExerciseAttemptInput.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ message: "Invalid input", issues: parsed.error.issues }, 400);
  const { response, selfRating, durationMs } = parsed.data;
  const db = getDb(c.env);
  const [ex] = await db.select().from(exercises).where(eq(exercises.id, c.req.param("id"))).limit(1);
  if (!ex) return c.json({ message: "Exercise not found" }, 404);

  const answer = ex.answer as Answer;
  const isCorrect = gradeExercise(ex, response);
  const skill = SKILL_BY_TARGET[ex.targetType];
  const now = new Date();

  // A verified use (spec 7.2): the first attempt at an item's cloze is correct and the item still exists. Any earlier
  // attempt disqualifies it, since a wrong answer reveals the correct one.
  let verifiedItemId: string | null = null;
  if (isCorrect && answer.itemId) {
    const [[item], [prior]] = await db.batch([
      db.select({ id: lexicalItems.id }).from(lexicalItems).where(eq(lexicalItems.id, answer.itemId)).limit(1),
      db.select({ n: sql<number>`count(*)` }).from(exerciseAttempts).where(eq(exerciseAttempts.exerciseId, ex.id)),
    ]);
    verifiedItemId = item && !prior?.n ? item.id : null;
  }

  const [, , estimates] = await db.batch([
    ...defaultProfileStatements(db, now),
    db.select().from(skillEstimates).where(eq(skillEstimates.skill, skill)).limit(1),
  ]);
  const prev = estimates[0]!;

  const writes: BatchItem[] = [
    db.insert(exerciseAttempts).values({
      exerciseId: ex.id, response, isCorrect, selfRating: selfRating ?? null, verifiedUseItemId: verifiedItemId,
    }),
    db.insert(activityLog).values({
      module: MODULE_BY_TARGET[ex.targetType], activityType: EXERCISE_ACTIVITY, refId: ex.id,
      durationS: creditedSeconds(durationMs, MAX_ANSWER_SECONDS), score: isCorrect === null ? null : Number(isCorrect), createdAt: now,
    }),
  ];
  if (isCorrect !== null && ex.cefr) {
    // Only items of known CEFR level adjust the estimate (spec 7.3); activities nudge the score only, the band and
    // its provenance change only through an assessment.
    const next = updateSkillScore(prev, isCorrect ? 1 : 0, ex.cefr);
    writes.push(db.update(skillEstimates).set({ score: Math.round(next.score), updatedAt: now }).where(eq(skillEstimates.skill, skill)));
  }
  const tag = answer.errorTag;
  if (isCorrect === false && tag && Object.hasOwn(ERROR_TAGS, tag)) {
    writes.push(errorEventInsert(db, {
      skill: ERROR_TAGS[tag as ErrorTag].skill, errorTag: tag as ErrorTag, targetType: "exercise", targetId: ex.id,
      sourceType: ex.targetType, sourceId: ex.targetId,
      snippet: `${(ex.prompt as Prompt).text} → ${response.trim() || "…"}`, correction: answer.accepted[0],
    }));
  }
  await db.batch(writes as [BatchItem, ...BatchItem[]]);
  if (verifiedItemId) await refreshItemStatus(db, verifiedItemId, now);

  const body: AttemptResult = {
    isCorrect,
    explanation: answer.explanation ?? null,
    correctAnswer: isCorrect === false ? (answer.accepted[0] ?? null) : null,
  };
  return c.json(body);
});
