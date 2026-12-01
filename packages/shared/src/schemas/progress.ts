import { z } from "zod";
import { CEFR_LEVELS, type CefrLevel, type Skill } from "../enums";
import type { AssessmentSummary } from "./assessment";
import type { RecurringError } from "./dashboard";

/** True when `tz` is an IANA time zone the runtime can format with. */
export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Partial update of the editable settings; at least one field. */
/** Every editable setting with its rules; also checks imported profile rows. */
export const SettingsFields = z.object({
  declaredLevel: z.enum(CEFR_LEVELS),
  targetLevel: z.enum(CEFR_LEVELS),
  professionalGoal: z.string().trim().max(500).nullable(),
  dailyMinutes: z.number().int().min(5).max(240),
  timezone: z.string().min(1).max(64).refine(isValidTimeZone, "Unknown time zone"),
  requestRetention: z.number().min(0.8).max(0.97),
  newCardsPerDay: z.number().int().min(0).max(50),
});
export const SettingsInput = SettingsFields.partial().strict().refine((v) => Object.keys(v).length > 0, "Nothing to update");
export type SettingsInput = z.infer<typeof SettingsInput>;

export type SettingsResponse = {
  nativeLanguage: string;
  targetLanguage: string;
  declaredLevel: CefrLevel;
  targetLevel: CefrLevel;
  professionalGoal: string | null;
  dailyMinutes: number;
  timezone: string;
  requestRetention: number;
  newCardsPerDay: number;
};

export type ProgressResponse = {
  /** Daily snapshots (last per local day, oldest first); today's point is the current estimate. */
  skills: { skill: Skill; history: { date: string; cefr: CefrLevel; score: number }[] }[];
  /** Local calendar weeks (Monday start, oldest first); `pct` is null when the week has no qualifying reviews. */
  retentionWeekly: { week: string; pct: number | null; reviews: number }[];
  recurringErrors: RecurringError[];
  studyMinutesWeekly: { week: string; minutes: number }[];
  /** Completed activities per kind inside the same weeks window (reviews, exercises, readings, assessments, ...). */
  activitiesCompleted: Record<string, number>;
  assessments: AssessmentSummary[];
};

export const EXPORT_VERSION = 1;

/** Tables in an export file, in import order (parents before children). The server owns the per-table filters. */
export const USER_TABLES = [
  "profile", "skill_estimates", "skill_estimate_history", "assessments", "assessment_answers", "study_sessions",
  "activity_log", "lexical_items", "senses", "examples", "item_relations", "common_mistakes", "readings",
  "reading_progress", "exercises", "exercise_attempts", "srs_cards", "review_logs", "error_events", "ai_interactions",
] as const;
export type UserTable = (typeof USER_TABLES)[number];

/** Raw column values exactly as stored in D1. */
export type ExportRow = Record<string, string | number | null>;

export type ExportPage = { rows: ExportRow[]; nextCursor?: string };

export type ExportFile = { version: typeof EXPORT_VERSION; exportedAt: string; tables: Record<string, ExportRow[]> };

export const MAX_IMPORT_ROWS = 500;

export const ImportInput = z.object({
  version: z.literal(EXPORT_VERSION),
  table: z.string().min(1).max(64),
  rows: z.array(z.record(z.string().max(64), z.union([z.string(), z.number(), z.null()]))).min(1).max(MAX_IMPORT_ROWS),
});
export type ImportInput = z.infer<typeof ImportInput>;
