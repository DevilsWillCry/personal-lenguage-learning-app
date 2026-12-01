import { localDate } from "@lla/shared";
import { DEFAULT_SETTINGS } from "../db/profile";
import type { Env } from "../env";
import { snapshotStatement } from "../progress/snapshot";

/** Idempotency keys and login attempts older than this are deleted. */
export const PRUNE_AFTER_DAYS = 30;
/** Most rows each prune deletes per night (indexed, so the statement stays cheap); more than a day's growth. */
export const PRUNE_BATCH = 1000;
/** D1 statements per run: profile + state read, then snapshot, two prunes and the state write once a day. */
export const MAINTENANCE_QUERY_BUDGET = 2 + 4;

const JOB = "daily";

/**
 * Once-a-day cron steps: the skill-estimate snapshot and pruning of `review_idempotency` and `login_attempts`
 * (rows older than 30 days, at most `PRUNE_BATCH` each). Later runs the same local day only read the state.
 * All writes, including the day mark, go in one batch, so a failed night is simply redone by the next run.
 */
export async function runMaintenance(env: Pick<Env, "DB">, now: Date): Promise<void> {
  const d1 = env.DB;
  const [profileRes, stateRes] = await d1.batch([
    d1.prepare("SELECT timezone FROM profile LIMIT 1"),
    d1.prepare("SELECT date FROM cron_state WHERE id = ?1").bind(JOB),
  ]);
  const timezone = (profileRes!.results as { timezone: string }[])[0]?.timezone ?? DEFAULT_SETTINGS.timezone;
  const today = localDate(now, timezone);
  if ((stateRes!.results as { date: string }[])[0]?.date === today) return;

  const cutoff = now.getTime() - PRUNE_AFTER_DAYS * 86_400_000;
  await d1.batch([
    snapshotStatement(d1, now, timezone),
    d1.prepare(`DELETE FROM review_idempotency WHERE key IN (
      SELECT key FROM review_idempotency WHERE created_at < ?1 LIMIT ?2)`).bind(cutoff, PRUNE_BATCH),
    d1.prepare(`DELETE FROM login_attempts WHERE id IN (
      SELECT id FROM login_attempts WHERE at < ?1 LIMIT ?2)`).bind(cutoff, PRUNE_BATCH),
    d1.prepare("INSERT INTO cron_state (id, date) VALUES (?1, ?2) ON CONFLICT(id) DO UPDATE SET date = excluded.date").bind(JOB, today),
  ]);
}
