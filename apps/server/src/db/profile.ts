import type { DB } from "./client";
import { profile } from "./schema";

export type ProfileSettings = { timezone: string; requestRetention: number; newCardsPerDay: number };

const DEFAULTS: ProfileSettings = { timezone: "Europe/Madrid", requestRetention: 0.9, newCardsPerDay: 10 };

/** Scheduling settings from the single profile row, with defaults before onboarding creates it. */
export async function getProfileSettings(db: DB): Promise<ProfileSettings> {
  const [p] = await db
    .select({ timezone: profile.timezone, requestRetention: profile.requestRetention, newCardsPerDay: profile.newCardsPerDay })
    .from(profile)
    .limit(1);
  return p ?? DEFAULTS;
}
