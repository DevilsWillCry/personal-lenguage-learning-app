import { Hono } from "hono";
import { SettingsInput, type SettingsResponse } from "@lla/shared";
import type { AppEnv } from "../app";
import { getDb, type DB } from "../db/client";
import { defaultProfileStatements } from "../db/profile";
import { profile } from "../db/schema";

export const settingsRoutes = new Hono<AppEnv>();

const toResponse = (p: typeof profile.$inferSelect): SettingsResponse => ({
  nativeLanguage: p.nativeLanguage,
  targetLanguage: p.targetLanguage,
  declaredLevel: p.declaredLevel,
  targetLevel: p.targetLevel,
  professionalGoal: p.professionalGoal,
  dailyMinutes: p.dailyMinutes,
  timezone: p.timezone,
  requestRetention: p.requestRetention,
  newCardsPerDay: p.newCardsPerDay,
});

/** Creates the profile on first open, applies `patch` (if any) and returns the row; one batch. */
async function loadProfile(db: DB, patch?: SettingsInput) {
  const [, , ...rest] = await db.batch([
    ...defaultProfileStatements(db),
    ...(patch ? [db.update(profile).set(patch)] : []),
    db.select().from(profile).limit(1),
  ]);
  const rows = rest.at(-1) as (typeof profile.$inferSelect)[];
  return rows[0]!;
}

settingsRoutes.get("/", async (c) => c.json(toResponse(await loadProfile(getDb(c.env)))));

settingsRoutes.put("/", async (c) => {
  const parsed = SettingsInput.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ message: "Invalid input", issues: parsed.error.issues }, 400);
  return c.json(toResponse(await loadProfile(getDb(c.env), parsed.data)));
});
