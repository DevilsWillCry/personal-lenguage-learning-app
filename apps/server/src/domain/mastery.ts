import type { ItemStatus, Rating } from "@lla/shared";
import type { CardState } from "./srs";

export type ItemCards = Partial<Record<"recognition" | "recall" | "cloze" | "production", CardState>>;

export const STABLE_DAYS = 21;
const solid = (c?: CardState): boolean => !!c && c.state === "review" && c.stability >= STABLE_DAYS;
const inReview = (c?: CardState): boolean => !!c && c.state === "review";
/** Statuses that prove the item was learned at some point. */
const EVER_LEARNED = new Set<ItemStatus>(["learned", "mastered", "forgotten"]);

/**
 * Derives an item's status from all its cards (spec 7.2). Precedence:
 * forgotten > learning > new > mastered > learned > consolidating > learning (fallback).
 * Fallback: some card was reviewed but recognition and recall are not both in
 * `review` (e.g. recognition reviewed, recall still new). Conservative choice: `learning`,
 * so progress is never reported before it is earned.
 * Forgotten: the last recall review was `again` on an item that had been learned, known either from its previous
 * status (learned, mastered or already forgotten) or from the recall card having been solid right before that
 * review (`recallWasSolid`), so a status that meanwhile dropped to `learning` (e.g. after a failed recognition)
 * does not hide the lapse. It lasts until recall is answered with anything but `again`.
 */
export function deriveItemStatus(input: {
  cards: ItemCards;
  lastRecallRating: Rating | null;
  /** The recall card was in review with stability >= 21 just before its last review. */
  recallWasSolid?: boolean;
  previousStatus: ItemStatus;
  hasVerifiedUse: boolean;
}): ItemStatus {
  const { cards, lastRecallRating, recallWasSolid = false, previousStatus, hasVerifiedUse } = input;
  const present = Object.values(cards).filter((c): c is CardState => !!c);

  if (lastRecallRating === "again" && (EVER_LEARNED.has(previousStatus) || recallWasSolid)) {
    return "forgotten";
  }
  if (present.some((c) => c.state === "learning" || c.state === "relearning")) return "learning";
  if (!present.some((c) => c.reps > 0)) return "new";

  const { recognition, recall, cloze, production } = cards;
  if (solid(recognition) && solid(recall)) {
    if (solid(cloze) && solid(production) && hasVerifiedUse) return "mastered";
    return "learned";
  }
  if (inReview(recognition) && inReview(recall)) return "consolidating";
  return "learning";
}

/**
 * True when any non-new card is due before `dayEnd`. New cards are excluded:
 * they are governed by the daily new-card limit, not by being overdue.
 */
export function isPending(cards: CardState[], dayEnd: Date): boolean {
  return cards.some((c) => c.state !== "new" && c.due.getTime() < dayEnd.getTime());
}
