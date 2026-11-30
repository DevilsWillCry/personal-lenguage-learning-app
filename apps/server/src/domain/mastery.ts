import type { ItemStatus, Rating } from "@lla/shared";
import type { CardState } from "./srs";

export type ItemCards = Partial<Record<"recognition" | "recall" | "cloze" | "production", CardState>>;

const STABLE_DAYS = 21;
const solid = (c?: CardState): boolean => !!c && c.state === "review" && c.stability >= STABLE_DAYS;
const inReview = (c?: CardState): boolean => !!c && c.state === "review";

/**
 * Derives an item's status from all its cards (spec 7.2). Precedence:
 * forgotten > learning > new > mastered > learned > consolidating > learning (fallback).
 * Fallback: some card was reviewed but recognition and recall are not both in
 * `review` (e.g. recognition reviewed, recall still new). Conservative choice: `learning`,
 * so progress is never reported before it is earned.
 */
export function deriveItemStatus(input: {
  cards: ItemCards;
  lastRecallRating: Rating | null;
  previousStatus: ItemStatus;
  hasVerifiedUse: boolean;
}): ItemStatus {
  const { cards, lastRecallRating, previousStatus, hasVerifiedUse } = input;
  const present = Object.values(cards).filter((c): c is CardState => !!c);

  if ((previousStatus === "learned" || previousStatus === "mastered") && lastRecallRating === "again") {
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
