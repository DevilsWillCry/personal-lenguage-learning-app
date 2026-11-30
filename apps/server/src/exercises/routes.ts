import { Hono } from "hono";
import { eq } from "drizzle-orm";
import {
  ERROR_TAGS, ExerciseAttemptInput, gradeTypedAnswer, normalizeAnswer, type AttemptResult, type ErrorTag, type Skill,
} from "@lla/shared";
import type { AppEnv } from "../app";
import { getDb, type DB } from "../db/client";
import { defaultProfileStatements } from "../db/profile";
import { exerciseAttempts, exercises, lexicalItems, skillEstimates } from "../db/schema";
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

exerciseRoutes.post("/:id/attempt", async (c) => {
  const parsed = ExerciseAttemptInput.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ message: "Invalid input", issues: parsed.error.issues }, 400);
  const { response, selfRating } = parsed.data;
  const db = getDb(c.env);
  const [ex] = await db.select().from(exercises).where(eq(exercises.id, c.req.param("id"))).limit(1);
  if (!ex) return c.json({ message: "Exercise not found" }, 404);

  const answer = ex.answer as Answer;
  const isCorrect = gradeExercise(ex, response);
  const skill = SKILL_BY_TARGET[ex.targetType];
  const now = new Date();

  // A correct auto-graded answer on an item's cloze is a verified use (spec 7.2), if the item still exists.
  let verifiedItemId: string | null = null;
  if (isCorrect && answer.itemId) {
    const [item] = await db.select({ id: lexicalItems.id }).from(lexicalItems).where(eq(lexicalItems.id, answer.itemId)).limit(1);
    verifiedItemId = item?.id ?? null;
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
  ];
  if (isCorrect !== null) {
    // Activities nudge the score only; the band and its provenance change only through an assessment.
    const next = updateSkillScore(prev, isCorrect ? 1 : 0, ex.cefr ?? prev.cefr);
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
