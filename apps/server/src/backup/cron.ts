import { EXPORT_VERSION, localDate, USER_TABLES, type ExportRow } from "@lla/shared";
import { DEFAULT_SETTINGS } from "../db/profile";
import type { Env } from "../env";
import { MAINTENANCE_QUERY_BUDGET, runMaintenance } from "./maintenance";
import { pageStatement } from "./export";

export const BACKUP_ROOT = "backups/";
export const KEEP_BACKUPS = 14;
/**
 * Pages (of up to 500 rows; 20 for readings) read per cron run, and the most page queries a run makes. Kept low
 * for the free plan's 10 ms CPU limit; `BACKUP_PAGES_PER_RUN` (1-6) overrides it.
 */
export const DEFAULT_PAGES_PER_RUN = 3;
export const MAX_PAGES_PER_RUN = 6;
/** D1 statements per run at the most pages: state + profile read, one query per table touched, the state write. */
export const BACKUP_QUERY_BUDGET = 2 + MAX_PAGES_PER_RUN + 1;
/** D1 statements per cron invocation: the daily steps plus one backup step. */
export const CRON_QUERY_BUDGET = MAINTENANCE_QUERY_BUDGET + BACKUP_QUERY_BUDGET;

/** Pages per run from `BACKUP_PAGES_PER_RUN`: an integer 1-6, otherwise the default (with a warning). */
export function pagesPerRun(env: Pick<Env, "BACKUP_PAGES_PER_RUN">): number {
  const raw = env.BACKUP_PAGES_PER_RUN;
  if (raw === undefined) return DEFAULT_PAGES_PER_RUN;
  const n = Number(raw);
  if (raw.trim() !== "" && Number.isInteger(n) && n >= 1 && n <= MAX_PAGES_PER_RUN) return n;
  console.warn(`BACKUP_PAGES_PER_RUN must be an integer from 1 to ${MAX_PAGES_PER_RUN}; using ${DEFAULT_PAGES_PER_RUN}`);
  return DEFAULT_PAGES_PER_RUN;
}

type TableProgress = { rows: number; chunks: string[] };

export type BackupManifest = {
  version: typeof EXPORT_VERSION;
  date: string;
  startedAt: string;
  completedAt: string;
  tables: Record<string, TableProgress>;
};

type State = { date: string; tableIdx: number; cursor: string | null; progress: Record<string, TableProgress>; startedAt: number; doneAt: number | null };
type StateRow = { date: string; table_idx: number; cursor: string | null; progress: string; started_at: number; done_at: number | null };

const setPrefix = (date: string) => `${BACKUP_ROOT}${date}/`;
const json = { httpMetadata: { contentType: "application/json" } };

/**
 * One step of the chunked daily backup to R2. The cron fires every 10 minutes from 03:00 to 03:50; each run reads at
 * most `pagesPerRun(env)` pages (current table first, then the following ones), writes each page as `backups/YYYY-MM-DD/<table>-<n>.json` and saves the
 * cursor in `backup_state`. When the last table is written it puts `manifest.json` (the completion mark) and prunes
 * to the newest 14 complete sets. An unfinished set is resumed (even on a later night) before a new one starts.
 * The set is not a point-in-time snapshot: `pnpm backup:pull` and D1 Time Travel are the authoritative backups.
 * Returns true when no work is pending (set complete, or no `BACKUPS` binding).
 */
export async function runBackup(env: Pick<Env, "DB" | "BACKUPS" | "BACKUP_PAGES_PER_RUN">, now: Date): Promise<boolean> {
  const bucket = env.BACKUPS;
  if (!bucket) {
    console.log("backup skipped: no BACKUPS R2 binding");
    return true;
  }
  const d1 = env.DB;
  const [stateRes, profileRes] = await d1.batch([
    d1.prepare("SELECT * FROM backup_state WHERE id = 'current'"),
    d1.prepare("SELECT timezone FROM profile LIMIT 1"),
  ]);
  const row = (stateRes!.results as StateRow[])[0];
  const timezone = (profileRes!.results as { timezone: string }[])[0]?.timezone ?? DEFAULT_SETTINGS.timezone;
  const today = localDate(now, timezone);

  let st: State | null = row
    ? { date: row.date, tableIdx: row.table_idx, cursor: row.cursor, progress: JSON.parse(row.progress), startedAt: row.started_at, doneAt: row.done_at }
    : null;
  if (!st || st.doneAt !== null) {
    if (st && st.date === today) return true;
    st = { date: today, tableIdx: 0, cursor: null, progress: {}, startedAt: now.getTime(), doneAt: null };
  }

  // Page budget, spent on the current table first: one statement reads all the pages it may still take
  // (LIMIT pages × size). Only when that table is exhausted does the run move on to the next one.
  const pages = pagesPerRun(env);
  let pagesLeft = pages;
  for (let reads = 0; reads < pages && pagesLeft > 0 && st.tableIdx < USER_TABLES.length; reads++) {
    const table = USER_TABLES[st.tableIdx]!;
    const requested = pagesLeft;
    const { stmt, size } = pageStatement(d1, table, st.cursor ?? undefined, requested);
    const { results } = await stmt.all<ExportRow>();
    const prog = (st.progress[table] ??= { rows: 0, chunks: [] });
    // Chunks are written before the state that points past them, so a failed run is simply redone.
    for (let i = 0; i < results.length; i += size) {
      const rows = results.slice(i, i + size);
      const key = `${setPrefix(st.date)}${table}-${prog.chunks.length}.json`;
      await bucket.put(key, JSON.stringify({ version: EXPORT_VERSION, table, rows }), json);
      prog.rows += rows.length;
      prog.chunks.push(key);
    }
    pagesLeft -= Math.ceil(results.length / size);
    if (results.length === size * requested) {
      // Every requested page was full: the table may have more rows.
      st.cursor = String(results.at(-1)!.id);
      break;
    }
    st.tableIdx++;
    st.cursor = null;
  }

  const done = st.tableIdx >= USER_TABLES.length;
  if (done) {
    const manifest: BackupManifest = {
      version: EXPORT_VERSION,
      date: st.date,
      startedAt: new Date(st.startedAt).toISOString(),
      completedAt: now.toISOString(),
      tables: Object.fromEntries(USER_TABLES.map((t) => [t, st.progress[t] ?? { rows: 0, chunks: [] }])),
    };
    await bucket.put(`${setPrefix(st.date)}manifest.json`, JSON.stringify(manifest), json);
    st.doneAt = now.getTime();
  }
  await d1.prepare(`
    INSERT INTO backup_state (id, date, table_idx, cursor, progress, started_at, done_at) VALUES ('current', ?1, ?2, ?3, ?4, ?5, ?6)
    ON CONFLICT(id) DO UPDATE SET date = excluded.date, table_idx = excluded.table_idx, cursor = excluded.cursor,
      progress = excluded.progress, started_at = excluded.started_at, done_at = excluded.done_at`)
    .bind(st.date, st.tableIdx, st.cursor, JSON.stringify(st.progress), st.startedAt, st.doneAt).run();
  if (done) await pruneBackups(bucket);
  return done;
}

async function listAll(bucket: R2Bucket, options: R2ListOptions): Promise<{ keys: string[]; prefixes: string[] }> {
  const keys: string[] = [];
  const prefixes: string[] = [];
  let cursor: string | undefined;
  do {
    const l = await bucket.list({ ...options, cursor });
    keys.push(...l.objects.map((o) => o.key));
    prefixes.push(...l.delimitedPrefixes);
    cursor = l.truncated ? l.cursor : undefined;
  } while (cursor);
  return { keys, prefixes };
}

/** Keeps the newest 14 complete sets (with a manifest); every set older than the oldest kept one is deleted. */
export async function pruneBackups(bucket: R2Bucket): Promise<void> {
  const { prefixes } = await listAll(bucket, { prefix: BACKUP_ROOT, delimiter: "/" });
  const sets = prefixes.sort();
  const complete: string[] = [];
  for (const set of sets) if (await bucket.head(`${set}manifest.json`)) complete.push(set);
  if (complete.length <= KEEP_BACKUPS) return;
  const oldestKept = complete[complete.length - KEEP_BACKUPS]!;
  for (const set of sets.filter((s) => s < oldestKept)) {
    const { keys } = await listAll(bucket, { prefix: set });
    for (let i = 0; i < keys.length; i += 1000) await bucket.delete(keys.slice(i, i + 1000));
  }
}

/**
 * Cron entry point: the once-a-day steps (skill snapshot and pruning; later runs the same local day skip them) and
 * one backup step, within `CRON_QUERY_BUDGET` statements. Every step runs; failures are rethrown together so they
 * show up in the Workers cron dashboard.
 */
export async function runDaily(env: Env, now: Date): Promise<void> {
  const errors: unknown[] = [];
  for (const step of [() => runMaintenance(env, now), () => runBackup(env, now)]) {
    try {
      await step();
    } catch (err) {
      errors.push(err);
    }
  }
  if (errors.length) throw new AggregateError(errors, "daily job failed");
}
