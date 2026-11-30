import { getTableColumns } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import { USER_TABLES, type ExportPage, type ExportRow, type UserTable } from "@lla/shared";
import * as s from "../db/schema";

/**
 * What a backup holds. User tables are exported whole, except three tables that mix seed content and user rows:
 * - `readings`: only `source_kind = 'user'` (pasted texts); seeded readings come back with `pnpm seed`.
 * - `exercises`: only `origin <> 'seed'` (template clozes/summaries the user's attempts point at); seeded ones
 *   have stable ids and come back with the seed.
 * - `common_mistakes`: only `target_type = 'item'` (the user's vocabulary notes); grammar-topic ones are seed.
 * Content tables (grammar_topics, grammar_examples, comparisons, assessment_items) and infra tables
 * (login_attempts, review_idempotency) are never exported.
 *
 * Restore assumes the seed is loaded first: user rows may reference seed rows (attempts on seeded exercises,
 * grammar cards, progress on seeded readings). `USER_TABLES` lists parents before children, so a table-by-table
 * import in that order satisfies every foreign key.
 */
type Spec = {
  table: SQLiteTable;
  /** SQL filter for export and the same rule as a row predicate for import (mixed seed/user tables). */
  filter?: string;
  keep?: (row: ExportRow) => boolean;
  pageSize?: number;
  /**
   * Secondary unique keys where an imported row takes over an existing row with another id (the existing one is
   * a default or a duplicate with no children). Other secondary-key clashes are skipped on import.
   */
  adopt?: string[];
  /** Single-row table: an import replaces whatever row exists. */
  singleton?: boolean;
};

/** Keyed by SQL table name; `USER_TABLES` (shared with the client) fixes the import order. */
const SPECS: Record<UserTable, Spec> = {
  profile: { table: s.profile, singleton: true },
  skill_estimates: { table: s.skillEstimates, adopt: ["skill"] },
  skill_estimate_history: { table: s.skillEstimateHistory },
  assessments: { table: s.assessments },
  assessment_answers: { table: s.assessmentAnswers, adopt: ["assessment_id", "item_id"] },
  study_sessions: { table: s.studySessions },
  activity_log: { table: s.activityLog },
  lexical_items: { table: s.lexicalItems },
  senses: { table: s.senses },
  examples: { table: s.examples },
  item_relations: { table: s.itemRelations },
  common_mistakes: { table: s.commonMistakes, filter: "target_type = 'item'", keep: (r) => r.target_type === "item" },
  // Pasted texts can be ~60k characters each, so their pages are small to keep responses and CPU bounded.
  readings: { table: s.readings, filter: "source_kind = 'user'", keep: (r) => r.source_kind === "user", pageSize: 20 },
  reading_progress: { table: s.readingProgress, adopt: ["reading_id"] },
  exercises: {
    table: s.exercises, filter: "origin <> 'seed'", keep: (r) => typeof r.origin === "string" && r.origin !== "seed",
  },
  exercise_attempts: { table: s.exerciseAttempts },
  srs_cards: { table: s.srsCards },
  review_logs: { table: s.reviewLogs },
  error_events: { table: s.errorEvents },
  ai_interactions: { table: s.aiInteractions },
};

export const PAGE_SIZE = 500;

export { USER_TABLES };

export const isUserTable = (table: string): table is UserTable => Object.hasOwn(SPECS, table);

export const specOf = (table: string): Spec => {
  if (!isUserTable(table)) throw new Error(`Not a user table: ${table}`);
  return SPECS[table];
};

/** The drizzle table behind a user table name (used by tests to check the mapping). */
export const userTable = (table: UserTable): SQLiteTable => SPECS[table].table;

/** SQL column names of a user table; the only names an import may write. */
export function tableColumns(table: string): Set<string> {
  return new Set(Object.values(getTableColumns(specOf(table).table)).map((c) => c.name));
}

/**
 * Unexecuted keyset query of a user table for `pages` consecutive pages (LIMIT pages × page size) after `cursor`;
 * `size` is the page size.
 */
export function pageStatement(d1: D1Database, table: string, cursor?: string, pages = 1): { stmt: D1PreparedStatement; size: number } {
  const spec = specOf(table);
  const size = spec.pageSize ?? PAGE_SIZE;
  const where = [spec.filter, cursor !== undefined ? "id > ?1" : undefined].filter(Boolean).join(" AND ");
  // `table` and `filter` come from the fixed list above, never from the request.
  const stmt = d1.prepare(`SELECT * FROM "${table}"${where ? ` WHERE ${where}` : ""} ORDER BY id LIMIT ${size * pages}`);
  return { stmt: cursor !== undefined ? stmt.bind(cursor) : stmt, size };
}

/** Page result: `nextCursor` is the last id when the page is full. */
export function toPage(results: ExportRow[], size: number): ExportPage {
  const last = results.at(-1);
  return results.length === size && last ? { rows: results, nextCursor: String(last.id) } : { rows: results };
}

/**
 * One keyset page of a user table, ordered by primary key, with raw D1 values (timestamps as epoch ms,
 * JSON as text) so an import writes them back unchanged.
 */
export async function exportPage(d1: D1Database, table: string, cursor?: string): Promise<ExportPage> {
  const { stmt, size } = pageStatement(d1, table, cursor);
  return toPage((await stmt.all<ExportRow>()).results, size);
}
