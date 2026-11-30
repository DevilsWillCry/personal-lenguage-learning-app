import type { ExportRow } from "@lla/shared";
import { isUserTable, tableColumns } from "./export";

export class ImportValidationError extends Error {}

/**
 * Writes one batch of exported rows with `INSERT OR REPLACE`, in a single D1 batch (all or nothing).
 * Only known user tables and their own column names are accepted, so names can be interpolated safely.
 * REPLACE deletes a conflicting row first, which cascades to its children when foreign keys are on; importing
 * the tables in `USER_TABLES` order (parents first) writes those children back afterwards.
 */
export async function importRows(d1: D1Database, table: string, rows: ExportRow[]): Promise<number> {
  if (!isUserTable(table)) throw new ImportValidationError(`Unknown table: ${table}`);
  const allowed = tableColumns(table);
  const stmts = rows.map((row, i) => {
    const cols = Object.keys(row);
    const bad = cols.find((c) => !allowed.has(c));
    if (bad) throw new ImportValidationError(`Row ${i}: unknown column "${bad}" for ${table}`);
    if (typeof row.id !== "string" || !row.id) throw new ImportValidationError(`Row ${i}: missing id`);
    const names = cols.map((c) => `"${c}"`).join(", ");
    const params = cols.map((_, j) => `?${j + 1}`).join(", ");
    return d1.prepare(`INSERT OR REPLACE INTO "${table}" (${names}) VALUES (${params})`).bind(...cols.map((c) => row[c]));
  });
  try {
    await d1.batch(stmts);
  } catch (err) {
    // Constraint failures (NOT NULL, CHECK, foreign keys) are bad input, not server faults.
    const message = err instanceof Error ? err.message : String(err);
    if (/constraint/i.test(message)) throw new ImportValidationError(`Rejected by the database: ${message}`);
    throw err;
  }
  return stmts.length;
}
