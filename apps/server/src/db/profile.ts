import { sql } from "drizzle-orm";
import { SKILLS } from "@lla/shared";
import type { DB } from "./client";
import { profile, skillEstimates } from "./schema";

export type ProfileSettings = { timezone: string; requestRetention: number; newCardsPerDay: number };

export const DEFAULT_SETTINGS: ProfileSettings = { timezone: "Europe/Madrid", requestRetention: 0.9, newCardsPerDay: 10 };

/** Scheduling settings from the single profile row, with defaults before onboarding creates it. */
export async function getProfileSettings(db: DB): Promise<ProfileSettings> {
  const [p] = await db
    .select({ timezone: profile.timezone, requestRetention: profile.requestRetention, newCardsPerDay: profile.newCardsPerDay })
    .from(profile)
    .limit(1);
  return p ?? DEFAULT_SETTINGS;
}

/**
 * Idempotent writes that create the single profile row (column defaults) and the 7 skill estimates at the
 * declared level (B1, `declared`, confidence `none`) when missing. Unexecuted, for use inside `db.batch`.
 */
export function defaultProfileStatements(db: DB, now = new Date()) {
  return [
    // Inlined literals (a generated uuid and an integer): drizzle's D1 batch cannot bind params on raw SQL.
    db.run(sql.raw(`INSERT INTO profile (id, created_at) SELECT '${crypto.randomUUID()}', ${now.getTime()} WHERE NOT EXISTS (SELECT 1 FROM profile)`)),
    db.insert(skillEstimates)
      .values(SKILLS.map((skill) => ({ skill, cefr: "B1" as const, score: 50, confidence: "none" as const, source: "declared" as const, updatedAt: now, createdAt: now })))
      .onConflictDoNothing({ target: skillEstimates.skill }),
  ] as const;
}
