import type { srsCards } from "./schema";
import type { CardPhase, CardState } from "../domain/srs";

type CardRow = typeof srsCards.$inferSelect;

const PHASES: CardPhase[] = ["new", "learning", "review", "relearning"];

/** Persisted columns that hold FSRS scheduling state. */
export type CardStateColumns = Pick<
  CardRow,
  "due" | "stability" | "difficulty" | "elapsedDays" | "scheduledDays" | "learningSteps" | "reps" | "lapses" | "state" | "lastReview"
>;

export function cardRowToState(row: CardStateColumns): CardState {
  return {
    due: row.due,
    stability: row.stability,
    difficulty: row.difficulty,
    elapsedDays: row.elapsedDays,
    scheduledDays: row.scheduledDays,
    learningSteps: row.learningSteps,
    reps: row.reps,
    lapses: row.lapses,
    state: PHASES[row.state] ?? "new",
    lastReview: row.lastReview,
  };
}

export function cardStateToRow(s: CardState): CardStateColumns {
  return {
    due: s.due,
    stability: s.stability,
    difficulty: s.difficulty,
    elapsedDays: s.elapsedDays,
    scheduledDays: s.scheduledDays,
    learningSteps: s.learningSteps,
    reps: s.reps,
    lapses: s.lapses,
    state: PHASES.indexOf(s.state),
    lastReview: s.lastReview,
  };
}
