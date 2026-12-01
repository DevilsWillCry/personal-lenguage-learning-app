import { createEmptyCard, fsrs, Rating as FsrsRating, State as FsrsState, type Card, type Grade } from "ts-fsrs";
import type { Rating } from "@lla/shared";

export type CardPhase = "new" | "learning" | "review" | "relearning";

export type CardState = {
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  /** Position inside the (re)learning steps; ts-fsrs needs it to schedule learning/relearning cards. */
  learningSteps: number;
  reps: number;
  lapses: number;
  state: CardPhase;
  lastReview: Date | null;
};

const GRADE: Record<Rating, Grade> = {
  again: FsrsRating.Again,
  hard: FsrsRating.Hard,
  good: FsrsRating.Good,
  easy: FsrsRating.Easy,
};

const TO_FSRS_STATE: Record<CardPhase, FsrsState> = {
  new: FsrsState.New,
  learning: FsrsState.Learning,
  review: FsrsState.Review,
  relearning: FsrsState.Relearning,
};

const FROM_FSRS_STATE: Record<FsrsState, CardPhase> = {
  [FsrsState.New]: "new",
  [FsrsState.Learning]: "learning",
  [FsrsState.Review]: "review",
  [FsrsState.Relearning]: "relearning",
};

const DAY_MS = 86_400_000;

function fromFsrs(card: Card, elapsedDays: number): CardState {
  return {
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: FROM_FSRS_STATE[card.state],
    lastReview: card.last_review ?? null,
  };
}

function toFsrs(c: CardState): Card {
  return {
    due: c.due,
    stability: c.stability,
    difficulty: c.difficulty,
    scheduled_days: c.scheduledDays,
    learning_steps: c.learningSteps,
    reps: c.reps,
    lapses: c.lapses,
    state: TO_FSRS_STATE[c.state],
    ...(c.lastReview ? { last_review: c.lastReview } : {}),
  };
}

export function newCardState(now: Date): CardState {
  return fromFsrs(createEmptyCard(now), 0);
}

export function scheduleReview(
  card: CardState,
  rating: Rating,
  now: Date,
  retention: number,
): { card: CardState; log: { before: CardState; after: CardState } } {
  const scheduler = fsrs({ request_retention: retention });
  const next = scheduler.next(toFsrs(card), now, GRADE[rating]).card;
  const elapsed = card.lastReview
    ? Math.max(0, Math.floor((now.getTime() - card.lastReview.getTime()) / DAY_MS))
    : 0;
  const after = fromFsrs(next, elapsed);
  return { card: after, log: { before: card, after } };
}

let curve: ReturnType<typeof fsrs> | undefined;

/**
 * FSRS probability of recalling the card at `now`: the lower, the more forgotten. 0 for new cards and for cards
 * without a last review (nothing to measure from).
 */
export function retrievability(card: CardState, now: Date): number {
  if (card.state === "new" || !card.lastReview) return 0;
  // The forgetting curve does not depend on the requested retention: one scheduler serves every call.
  curve ??= fsrs();
  return curve.retrievability(toFsrs(card), now);
}

export function shouldUnlockAdvanced(recall: CardState): boolean {
  return recall.stability >= 3;
}
