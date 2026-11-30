import { and, desc, eq } from "drizzle-orm";
import type { ItemStatus } from "@lla/shared";
import { cardRowToState } from "../db/cards";
import type { DB } from "../db/client";
import { exerciseAttempts, lexicalItems, reviewLogs, srsCards } from "../db/schema";
import { deriveItemStatus, type ItemCards } from "../domain/mastery";

/** Recomputes and persists `lexical_items.status` from its cards, last recall review and verified uses. */
export async function refreshItemStatus(db: DB, itemId: string, _now: Date): Promise<ItemStatus> {
  const [item] = await db.select({ status: lexicalItems.status }).from(lexicalItems).where(eq(lexicalItems.id, itemId));
  if (!item) throw new Error(`Unknown item ${itemId}`);

  const rows = await db.select().from(srsCards).where(eq(srsCards.itemId, itemId));
  const cards: ItemCards = {};
  let recallId: string | undefined;
  for (const r of rows) {
    if (r.cardType === "recognition" || r.cardType === "recall" || r.cardType === "cloze" || r.cardType === "production") {
      cards[r.cardType] = cardRowToState(r);
      if (r.cardType === "recall") recallId = r.id;
    }
  }

  let lastRecallRating = null;
  if (recallId) {
    const [log] = await db
      .select({ rating: reviewLogs.rating })
      .from(reviewLogs)
      .where(eq(reviewLogs.cardId, recallId))
      .orderBy(desc(reviewLogs.reviewedAt))
      .limit(1);
    lastRecallRating = log?.rating ?? null;
  }

  const [verified] = await db
    .select({ id: exerciseAttempts.id })
    .from(exerciseAttempts)
    .where(and(eq(exerciseAttempts.verifiedUseItemId, itemId), eq(exerciseAttempts.isCorrect, true)))
    .limit(1);

  const status = deriveItemStatus({
    cards,
    lastRecallRating,
    previousStatus: item.status,
    hasVerifiedUse: !!verified,
  });
  if (status !== item.status) await db.update(lexicalItems).set({ status }).where(eq(lexicalItems.id, itemId));
  return status;
}
