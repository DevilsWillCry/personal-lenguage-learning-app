import { z } from "zod";
import { CEFR_LEVELS, type CefrLevel, type ItemStatus } from "../enums";
import type { SkillEstimateView } from "./assessment";

export const PLAN_MINUTES = [15, 25, 40, 60] as const;
export type PlanMinutes = (typeof PLAN_MINUTES)[number];

const PlanMinutesSchema = z.literal(PLAN_MINUTES);

export const PLAN_BLOCK_KINDS = ["reviews", "grammar_reinforcement", "vocab_reinforcement", "reading", "new_words", "production"] as const;
export type PlanBlockKind = (typeof PLAN_BLOCK_KINDS)[number];

export const PlanBlock = z.object({
  kind: z.enum(PLAN_BLOCK_KINDS),
  minutes: z.number().int().min(1).max(60),
  reasonEs: z.string().min(1).max(500),
  target: z.object({
    slug: z.string().max(100).optional(),
    cefr: z.enum(CEFR_LEVELS).optional(),
    count: z.number().int().min(0).max(100_000).optional(),
  }).optional(),
});
export type PlanBlock = z.infer<typeof PlanBlock>;

/** `minutes` arrives as a query string; only the four offered budgets are valid. */
export const DashboardQuery = z.object({
  minutes: z.enum(["15", "25", "40", "60"]).default("25").transform((m) => Number(m) as PlanMinutes),
});

export const SessionStartInput = z.object({
  plannedMinutes: PlanMinutesSchema,
  plan: z.array(PlanBlock).max(10),
});
export type SessionStartInput = z.infer<typeof SessionStartInput>;

export const SessionFinishInput = z.object({ perceivedDifficulty: z.number().int().min(1).max(5) });
export type SessionFinishInput = z.infer<typeof SessionFinishInput>;

export type SessionFinishResult = { actualMinutes: number; accuracy: number | null };

export type RecurringError = { tag: string; labelEs: string; count: number; topicSlug?: string };

export type DashboardResponse = {
  /** Median of the assessed skills, or the declared level while none is assessed. */
  overall: { cefr: CefrLevel; label: string; assessed: boolean };
  skills: Omit<SkillEstimateView, "updatedAt">[];
  goal: { targetLevel: CefrLevel; dailyMinutes: number; professionalGoal: string | null };
  studyMinutesWeek: number;
  vocabStats: Record<ItemStatus | "pending", number>;
  /** Due cards (vocabulary and grammar) before the end of the user's local day. */
  dueToday: number;
  recurringErrors: RecurringError[];
  /** The last 7 local days, oldest first; `date` is YYYY-MM-DD in the user's time zone. */
  weekly: { date: string; minutes: number; reviews: number }[];
  plan: PlanBlock[];
  hasAssessment: boolean;
  activeSession: { id: string; startedAt: string; plannedMinutes: number | null } | null;
};
