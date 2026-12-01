import { and, eq, inArray } from "drizzle-orm";
import { ERROR_TAGS, type CardType, type ErrorTag, type ReviewInput, type ReviewResult } from "@lla/shared";
import { creditedSeconds, MAX_ANSWER_SECONDS } from "../db/activity";
import { cardRowToState, cardStateToRow } from "../db/cards";
import type { DB } from "../db/client";
import { getProfileSettings } from "../db/profile";
import { activityLog, examples, exercises, lexicalItems, reviewIdempotency, reviewLogs, srsCards } from "../db/schema";
import { newCardState, scheduleReview, shouldUnlockAdvanced } from "../domain/srs";
import { recordError } from "../errors/record";
import { refreshItemStatus } from "../vocab/status";
import { isReconstructable, parseExerciseAnswer } from "./prompt";
import { AUTO_GRADED_EXERCISES, NEW_REVIEW_ACTIVITY, REVIEW_ACTIVITY } from "./queue";

export class IdempotencyConflictError extends Error {
  constructor() {
    super("Idempotency key already used for another card");
  }
}

export class InvalidExerciseError extends Error {
  constructor() {
    super("exerciseId is not an auto-gradable exercise of this card's topic");
  }
}

type CardRow = typeof srsCards.$inferSelect;
type AnsweredExercise = { id: string; answer: unknown };
type BatchItem = Parameters<DB["batch"]>[0][number];

export function isUniqueViolation(err: unknown): boolean {
  for (let e: unknown = err; e instanceof Error; e = e.cause) {
    if (/UNIQUE constraint failed/i.test(e.message)) return true;
  }
  return false;
}

/** Outcome of an already-applied review: the card as it stands now. */
async function storedResult(db: DB, cardId: string): Promise<ReviewResult | null> {
  const [card] = await db.select({ due: srsCards.due, itemId: srsCards.itemId }).from(srsCards).where(eq(srsCards.id, cardId));
  if (!card) return null;
  if (!card.itemId) return { nextDue: card.due.toISOString() };
  const [item] = await db.select({ status: lexicalItems.status }).from(lexicalItems).where(eq(lexicalItems.id, card.itemId));
  return { nextDue: card.due.toISOString(), ...(item ? { itemStatus: item.status } : {}) };
}

/**
 * The exercise being answered on a grammar card: the client-sent `exerciseId` (validated against
 * the card's topic and auto-gradable types), else the last one shown. Vocabulary cards take none.
 */
async function resolveExercise(db: DB, card: CardRow, exerciseId: string | undefined): Promise<AnsweredExercise | null> {
  if (!card.grammarTopicId) {
    if (exerciseId !== undefined) throw new InvalidExerciseError();
    return null;
  }
  const id = exerciseId ?? card.lastExerciseId;
  if (!id) return null;
  const [ex] = await db
    .select({ id: exercises.id, answer: exercises.answer })
    .from(exercises)
    .where(and(
      eq(exercises.id, id),
      eq(exercises.targetType, "topic"),
      eq(exercises.targetId, card.grammarTopicId),
      inArray(exercises.type, [...AUTO_GRADED_EXERCISES]),
    ));
  if (!ex && exerciseId !== undefined) throw new InvalidExerciseError();
  return ex ?? null;
}

async function recordFailure(db: DB, card: CardRow, exercise: AnsweredExercise | null, input: ReviewInput): Promise<void> {
  const base = { sourceType: "review", sourceId: card.id, snippet: input.responseText ?? "" };
  if (card.itemId) {
    await recordError(db, { ...base, skill: "vocabulary", errorTag: "vocab.recall_failure", targetType: "item", targetId: card.itemId });
    return;
  }
  const answer = exercise && parseExerciseAnswer(exercise.answer);
  const tag = answer?.errorTag;
  if (!answer || !tag || !Object.hasOwn(ERROR_TAGS, tag)) return;
  await recordError(db, {
    ...base,
    skill: ERROR_TAGS[tag as ErrorTag].skill,
    errorTag: tag as ErrorTag,
    targetType: "grammar_topic",
    targetId: card.grammarTopicId!,
    correction: answer.accepted[0],
  });
}

/** Whether some example of the item has at least 3 words to reorder (a reconstruction card needs one). */
async function hasReconstructableExample(db: DB, itemId: string): Promise<boolean> {
  const rows = await db.select({ s: examples.sentenceEn }).from(examples).where(eq(examples.itemId, itemId)).limit(50);
  return rows.some((x) => isReconstructable(x.s));
}

/**
 * Unexecuted insert of the item's advanced cards: cloze and production, plus reconstruction when `withReconstruction`.
 * Existing cards are left alone, so it is safe to repeat.
 */
function advancedCardsInsert(db: DB, itemId: string, now: Date, withReconstruction: boolean) {
  const fresh = cardStateToRow(newCardState(now));
  const types: CardType[] = ["cloze", "production", ...(withReconstruction ? (["reconstruction"] as const) : [])];
  return db.insert(srsCards).values(types.map((cardType) => ({ itemId, cardType, ...fresh }))).onConflictDoNothing();
}

/**
 * Applies one review. The idempotency row, review log, card update, advanced-card unlock
 * and activity entry are written in a single batch led by the idempotency insert, so a repeated
 * key aborts the whole batch and the stored outcome is returned instead.
 * Returns null when the card does not exist; throws InvalidExerciseError for a foreign `exerciseId`.
 */
export async function applyReview(db: DB, cardId: string, input: ReviewInput, now: Date): Promise<ReviewResult | null> {
  const [seen] = await db.select().from(reviewIdempotency).where(eq(reviewIdempotency.key, input.idempotencyKey));
  if (seen) {
    if (seen.cardId !== cardId) throw new IdempotencyConflictError();
    return storedResult(db, cardId);
  }

  const [card] = await db.select().from(srsCards).where(eq(srsCards.id, cardId));
  if (!card) return null;
  const exercise = await resolveExercise(db, card, input.exerciseId);

  const { requestRetention } = await getProfileSettings(db);
  const before = cardRowToState(card);
  const { card: after } = scheduleReview(before, input.rating, now, requestRetention);
  const wasCorrect = input.rating !== "again";

  const stmts: BatchItem[] = [
    db.insert(reviewIdempotency).values({ key: input.idempotencyKey, cardId, createdAt: now }),
    db.insert(reviewLogs).values({
      cardId,
      rating: input.rating,
      responseText: input.responseText ?? null,
      wasCorrect,
      responseMs: input.responseMs,
      reviewedAt: now,
      stateBefore: before,
      stateAfter: after,
    }),
    db.update(srsCards)
      .set({ ...cardStateToRow(after), ...(exercise ? { lastExerciseId: exercise.id } : {}) })
      .where(eq(srsCards.id, cardId)),
    db.insert(activityLog).values({
      module: "reviews",
      activityType: before.state === "new" ? NEW_REVIEW_ACTIVITY : REVIEW_ACTIVITY,
      refId: cardId,
      // Study time credited is capped (an abandoned card is not an hour of study); review_logs keeps the raw value.
      durationS: creditedSeconds(input.responseMs, MAX_ANSWER_SECONDS),
      score: wasCorrect ? 1 : 0,
      createdAt: now,
    }),
  ];
  if (card.cardType === "recall" && card.itemId && shouldUnlockAdvanced(after)) {
    stmts.push(advancedCardsInsert(db, card.itemId, now, await hasReconstructableExample(db, card.itemId)));
  }

  try {
    await db.batch(stmts as [BatchItem, ...BatchItem[]]);
  } catch (err) {
    // A concurrent request with the same key won the race: nothing of ours was written.
    if (!isUniqueViolation(err)) throw err;
    const [winner] = await db.select().from(reviewIdempotency).where(eq(reviewIdempotency.key, input.idempotencyKey));
    if (!winner) throw err;
    if (winner.cardId !== cardId) throw new IdempotencyConflictError();
    return storedResult(db, cardId);
  }

  if (!wasCorrect) await recordFailure(db, card, exercise, input);
  const result: ReviewResult = { nextDue: after.due.toISOString() };
  if (card.itemId) result.itemStatus = await refreshItemStatus(db, card.itemId, now);
  return result;
}
