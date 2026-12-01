import { getTableConfig } from "drizzle-orm/sqlite-core";
import { SettingsFields, type ExportRow } from "@lla/shared";
import { isUserTable, specOf, tableColumns } from "./export";

export class ImportValidationError extends Error {}

export type ImportResult = { imported: number; skipped: number };

const q = (name: string) => `"${name}"`;

/** Profile columns that the settings form edits, checked with the same rules (a bad timezone would break every page). */
const PROFILE_SETTINGS: Record<string, keyof typeof SettingsFields.shape> = {
  declared_level: "declaredLevel",
  target_level: "targetLevel",
  professional_goal: "professionalGoal",
  daily_minutes: "dailyMinutes",
  timezone: "timezone",
  request_retention: "requestRetention",
  new_cards_per_day: "newCardsPerDay",
};

/** Field-level checks beyond column names; returns the problem, or null when the row is fine. */
function rowProblem(table: string, row: ExportRow): string | null {
  if (table !== "profile") return null;
  const settings = Object.fromEntries(
    Object.entries(PROFILE_SETTINGS).filter(([col]) => col in row).map(([col, key]) => [key, row[col]]),
  );
  const parsed = SettingsFields.partial().safeParse(settings);
  if (parsed.success) return null;
  const issue = parsed.error.issues[0]!;
  return `invalid ${String(issue.path[0])}: ${issue.message}`;
}

/**
 * Merges one batch of exported rows, in a single D1 batch (all or nothing). It never deletes user rows:
 * - same id: the row in the file overwrites the stored columns (`ON CONFLICT(id) DO UPDATE`), so children created
 *   after the export survive (REPLACE would delete and cascade);
 * - same secondary key, other id: tables listed in `adopt` take the imported id over (defaults such as the 7 skill
 *   estimates a fresh database creates); any other clash is skipped (`ON CONFLICT DO NOTHING`);
 * - a foreign key pointing at a missing row (e.g. its parent was skipped, or the seed is not loaded): skipped;
 * - seed rows in mixed tables (spec `keep`): skipped;
 * - `profile` is a singleton: the imported row replaces any other profile row; its settings must pass the
 *   settings form rules (`SettingsFields`), or the batch is rejected.
 * Only known user tables and their own column names are accepted, so names can be interpolated safely.
 */
export async function importRows(d1: D1Database, table: string, rows: ExportRow[]): Promise<ImportResult> {
  if (!isUserTable(table)) throw new ImportValidationError(`Unknown table: ${table}`);
  const spec = specOf(table);
  const allowed = tableColumns(table);
  if (spec.singleton && rows.length > 1) throw new ImportValidationError(`${table} holds a single row`);
  const fks = getTableConfig(spec.table).foreignKeys.map((fk) => {
    const ref = fk.reference();
    return { column: ref.columns[0]!.name, parent: getTableConfig(ref.foreignTable).name, parentColumn: ref.foreignColumns[0]!.name };
  });

  const kept = rows.filter((row, i) => {
    const cols = Object.keys(row);
    const bad = cols.find((c) => !allowed.has(c));
    if (bad) throw new ImportValidationError(`Row ${i}: unknown column "${bad}" for ${table}`);
    if (typeof row.id !== "string" || !row.id) throw new ImportValidationError(`Row ${i}: missing id`);
    const problem = rowProblem(table, row);
    if (problem) throw new ImportValidationError(`Row ${i}: ${problem}`);
    return spec.keep ? spec.keep(row) : true;
  });

  const stmts = kept.map((row) => {
    const cols = Object.keys(row);
    const select = cols.map((c, j) => `?${j + 1} AS ${q(c)}`).join(", ");
    const where = fks
      .filter((fk) => cols.includes(fk.column))
      .map((fk) => `(r.${q(fk.column)} IS NULL OR EXISTS (SELECT 1 FROM ${q(fk.parent)} p WHERE p.${q(fk.parentColumn)} = r.${q(fk.column)}))`);
    const set = (names: string[]) => names.map((c) => `${q(c)} = excluded.${q(c)}`).join(", ");
    const others = cols.filter((c) => c !== "id");
    const clauses = [
      others.length ? `ON CONFLICT("id") DO UPDATE SET ${set(others)}` : `ON CONFLICT("id") DO NOTHING`,
      ...(spec.adopt && spec.adopt.every((c) => cols.includes(c)) ? [`ON CONFLICT(${spec.adopt.map(q).join(", ")}) DO UPDATE SET ${set(cols)}`] : []),
      "ON CONFLICT DO NOTHING",
    ];
    // The WHERE is always present: it also keeps SQLite from reading ON CONFLICT as a join constraint.
    const sql = `INSERT INTO ${q(table)} (${cols.map(q).join(", ")}) SELECT * FROM (SELECT ${select}) AS r `
      + `WHERE ${where.length ? where.join(" AND ") : "1"} ${clauses.join(" ")}`;
    return d1.prepare(sql).bind(...cols.map((c) => row[c]));
  });
  const single = spec.singleton && kept[0]
    ? [d1.prepare(`DELETE FROM ${q(table)} WHERE "id" <> ?1`).bind(kept[0].id)]
    : [];
  if (!stmts.length) return { imported: 0, skipped: rows.length };

  let results: D1Result[];
  try {
    results = await d1.batch([...single, ...stmts]);
  } catch (err) {
    // Constraint failures (NOT NULL, CHECK) are bad input, not server faults.
    const message = err instanceof Error ? err.message : String(err);
    if (/constraint/i.test(message)) throw new ImportValidationError(`Rejected by the database: ${message}`);
    throw err;
  }
  const imported = results.slice(single.length).filter((r) => (r.meta.changes ?? 0) > 0).length;
  return { imported, skipped: rows.length - imported };
}
