import { EXPORT_VERSION, localDate, type ExportFile, type ExportRow } from "@lla/shared";
import { getDb } from "../db/client";
import { getProfileSettings } from "../db/profile";
import type { Env } from "../env";
import { snapshotSkillEstimates } from "../progress/snapshot";
import { exportPage, USER_TABLES } from "./export";

export const BACKUP_PREFIX = "backups/app-";
export const KEEP_BACKUPS = 14;

/** Full export file, read page by page like the client does. */
export async function buildExport(d1: D1Database, now: Date): Promise<ExportFile> {
  const tables: Record<string, ExportRow[]> = {};
  for (const table of USER_TABLES) {
    const rows: ExportRow[] = [];
    let cursor: string | undefined;
    do {
      const page = await exportPage(d1, table, cursor);
      rows.push(...page.rows);
      cursor = page.nextCursor;
    } while (cursor);
    tables[table] = rows;
  }
  return { version: EXPORT_VERSION, exportedAt: now.toISOString(), tables };
}

/**
 * Daily backup to R2 as `backups/app-YYYY-MM-DD.json` (the user's local date), keeping the newest 14.
 * Without the `BACKUPS` binding (R2 not enabled on the account) it only logs and returns.
 */
export async function runBackup(env: Pick<Env, "DB" | "BACKUPS">, now: Date): Promise<void> {
  const bucket = env.BACKUPS;
  if (!bucket) {
    console.log("backup skipped: no BACKUPS R2 binding");
    return;
  }
  const { timezone } = await getProfileSettings(getDb(env));
  const file = await buildExport(env.DB, now);
  await bucket.put(`${BACKUP_PREFIX}${localDate(now, timezone)}.json`, JSON.stringify(file), {
    httpMetadata: { contentType: "application/json" },
  });

  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const listed = await bucket.list({ prefix: BACKUP_PREFIX, cursor });
    keys.push(...listed.objects.map((o) => o.key));
    cursor = listed.truncated ? listed.cursor : undefined;
  } while (cursor);
  // Dates in the key sort chronologically.
  const stale = keys.sort().slice(0, Math.max(0, keys.length - KEEP_BACKUPS));
  if (stale.length) await bucket.delete(stale);
}

/**
 * Cron entry point. The snapshot runs first so the day's backup includes it; each step is isolated so one
 * failing does not skip the other.
 */
export async function runDaily(env: Env, now: Date): Promise<void> {
  const steps: [string, () => Promise<void>][] = [
    ["skill snapshot", () => snapshotSkillEstimates(env, now)],
    ["backup", () => runBackup(env, now)],
  ];
  for (const [name, step] of steps) {
    try {
      await step();
    } catch (err) {
      console.error(`daily ${name} failed`, err);
    }
  }
}
