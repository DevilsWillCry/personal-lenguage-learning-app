import { localDayBounds } from "@lla/shared";
import { getDb } from "../db/client";
import { getProfileSettings } from "../db/profile";
import type { Env } from "../env";

/**
 * Statement that copies every current skill estimate into `skill_estimate_history`, at most once per skill and
 * local day (a skill that already has a row that day, e.g. from an assessment, is skipped).
 */
export function snapshotStatement(d1: D1Database, now: Date, timezone: string): D1PreparedStatement {
  const { start, end } = localDayBounds(now, timezone);
  return d1.prepare(`
    INSERT INTO skill_estimate_history (id, skill, cefr, score, confidence, source, created_at)
    SELECT lower(hex(randomblob(16))), s.skill, s.cefr, s.score, s.confidence, s.source, ?1
    FROM skill_estimates s
    WHERE NOT EXISTS (
      SELECT 1 FROM skill_estimate_history h WHERE h.skill = s.skill AND h.created_at >= ?2 AND h.created_at < ?3
    )`).bind(now.getTime(), start.getTime(), end.getTime());
}

/**
 * Daily skill snapshot (see `snapshotStatement`). Activity-driven estimate changes write no history, so this daily
 * point is what the Progress charts plot between assessments.
 */
export async function snapshotSkillEstimates(env: Pick<Env, "DB">, now: Date): Promise<void> {
  const { timezone } = await getProfileSettings(getDb(env));
  await snapshotStatement(env.DB, now, timezone).run();
}
