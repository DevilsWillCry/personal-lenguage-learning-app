import { Hono } from "hono";
import { asc } from "drizzle-orm";
import type { ProfileResponse } from "@lla/shared";
import type { AppEnv } from "../app";
import { getDb } from "../db/client";
import { defaultProfileStatements } from "../db/profile";
import { profile, skillEstimates } from "../db/schema";

export const profileRoutes = new Hono<AppEnv>();

/** First open: lazily creates the default profile and the 7 declared skill estimates. */
profileRoutes.get("/", async (c) => {
  const db = getDb(c.env);
  const [, , profiles, skills] = await db.batch([
    ...defaultProfileStatements(db),
    db.select().from(profile).limit(1),
    db.select().from(skillEstimates).orderBy(asc(skillEstimates.skill)).limit(20),
  ]);
  const p = profiles[0]!;
  const body: ProfileResponse = {
    profile: {
      nativeLanguage: p.nativeLanguage, targetLanguage: p.targetLanguage, declaredLevel: p.declaredLevel,
      targetLevel: p.targetLevel, dailyMinutes: p.dailyMinutes, timezone: p.timezone,
    },
    skills: skills.map((s) => ({
      skill: s.skill, cefr: s.cefr, score: s.score, confidence: s.confidence, source: s.source, updatedAt: s.updatedAt.toISOString(),
    })),
  };
  return c.json(body);
});
