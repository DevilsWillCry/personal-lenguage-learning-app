import { eq } from "drizzle-orm";
import { ERROR_TAGS, type ErrorTag, type ReviewInput, type ReviewResult } from "@lla/shared";
import { cardRowToState, cardStateToRow } from "../db/cards";
import type { DB } from "../db/client";
import { getProfileSettings } from "../db/profile";
import { activityLog, exercises, lexicalItems, reviewIdempotency, reviewLogs, srsCards } from "../db/schema";
import { newCardState, scheduleReview, shouldUnlockAdvanced } from "../domain/srs";
import { recordError } from "../errors/record";
import { refreshItemStatus } from "../vocab/status";
import { parseExerciseAnswer } from "./prompt";
import { NEW_REVIEW_ACTIVITY, REVIEW_ACTIVITY } from "./queue";

export class IdempotencyConflictError extends Error {
  constructor() {
    super("Idempotency key already used for another card");
  }
}

type CardRow = typeof srsCards.$inferSelect;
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

async function recordFailure(db: DB, card: CardRow, input: ReviewInput): Promise<void> {
  const base = { sourceType: "review", sourceId: card.id, snippet: input.responseText ?? "" };
  if (card.itemId) {
    await recordError(db, { ...base, skill: "vocabulary", errorTag: "vocab.recall_failure", targetType: "item", targetId: card.itemId });
    return;
  }
  if (!card.lastExerciseId || !card.grammarTopicId) return;
  const [ex] = await db.select({ answer: exercises.answer }).from(exercises).where(eq(exercises.id, card.lastExerciseId));
  const answer = ex && parseExerciseAnswer(ex.answer);
  const tag = answer?.errorTag;
  if (!answer || !tag || !(tag in ERROR_TAGS)) return;
  await recordError(db, {
    ...base,
    skill: ERROR_TAGS[tag as ErrorTag].skill,
    errorTag: tag as ErrorTag,
    targetType: "grammar_topic",
    targetId: card.grammarTopicId,
    correction: answer.accepted[0],
  });
}

/**
 * Applies one review. The idempotency row, review log, card update, cloze/production unlock
 * and activity entry are written in a single batch led by the idempotency insert, so a repeated
 * key aborts the whole batch and the stored outcome is returned instead.
 * Returns null when the card does not exist.
 */
export async function applyReview(db: DB, cardId: string, input: ReviewInput, now: Date): Promise<ReviewResult | null> {
  const [seen] = await db.select().from(reviewIdempotency).where(eq(reviewIdempotency.key, input.idempotencyKey));
  if (seen) {
    if (seen.cardId !== cardId) throw new IdempotencyConflictError();
    return storedResult(db, cardId);
  }

  const [card] = await db.select().from(srsCards).where(eq(srsCards.id, cardId));
  if (!card) return null;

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
    db.update(srsCards).set(cardStateToRow(after)).where(eq(srsCards.id, cardId)),
    db.insert(activityLog).values({
      module: "reviews",
      activityType: before.state === "new" ? NEW_REVIEW_ACTIVITY : REVIEW_ACTIVITY,
      refId: cardId,
      durationS: Math.round(input.responseMs / 1000),
      score: wasCorrect ? 1 : 0,
      createdAt: now,
    }),
  ];
  if (card.cardType === "recall" && card.itemId && shouldUnlockAdvanced(after)) {
    const fresh = cardStateToRow(newCardState(now));
    stmts.push(db.insert(srsCards).values([
      { itemId: card.itemId, cardType: "cloze" as const, ...fresh },
      { itemId: card.itemId, cardType: "production" as const, ...fresh },
    ]).onConflictDoNothing());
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

  if (!wasCorrect) await recordFailure(db, card, input);
  const result: ReviewResult = { nextDue: after.due.toISOString() };
  if (card.itemId) result.itemStatus = await refreshItemStatus(db, card.itemId, now);
  return result;
}
