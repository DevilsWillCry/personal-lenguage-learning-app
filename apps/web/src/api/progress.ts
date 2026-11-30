import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  EXPORT_VERSION, MAX_IMPORT_ROWS, USER_TABLES,
  type ExportFile, type ExportPage, type ExportRow, type ProgressResponse, type SettingsInput, type SettingsResponse,
} from "@lla/shared";
import { api } from "./client";

export const progressKeys = { progress: ["progress"] as const, settings: ["settings"] as const };

export const useProgress = () =>
  useQuery({ queryKey: progressKeys.progress, queryFn: () => api<ProgressResponse>("/api/progress") });

export const useSettings = () =>
  useQuery({ queryKey: progressKeys.settings, queryFn: () => api<SettingsResponse>("/api/settings") });

export function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SettingsInput) => api<SettingsResponse>("/api/settings", { method: "PUT", body: JSON.stringify(input) }),
    onSuccess: (data) => {
      qc.setQueryData(progressKeys.settings, data);
      // Time zone and limits change the dashboard and progress buckets.
      void qc.invalidateQueries();
    },
  });
}

/** Reads every user table page by page and composes the versioned export file. */
export async function exportAll(onTable?: (table: string) => void): Promise<ExportFile> {
  const tables: Record<string, ExportRow[]> = {};
  for (const table of USER_TABLES) {
    onTable?.(table);
    const rows: ExportRow[] = [];
    let cursor: string | undefined;
    do {
      const q = new URLSearchParams({ table, ...(cursor ? { cursor } : {}) });
      const page = await api<ExportPage>(`/api/export?${q}`);
      rows.push(...page.rows);
      cursor = page.nextCursor;
    } while (cursor);
    tables[table] = rows;
  }
  return { version: EXPORT_VERSION, exportedAt: new Date().toISOString(), tables };
}

export const exportFileName = (at: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `lla-export-${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}.json`;
};

/** Checks the top-level shape and version of a parsed export file; throws a readable message otherwise. */
export function parseExportFile(text: string): ExportFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("The file is not valid JSON.");
  }
  const f = data as Partial<ExportFile> | null;
  if (!f || typeof f !== "object" || !f.tables || typeof f.tables !== "object") throw new Error("This is not an export file.");
  if (f.version !== EXPORT_VERSION) throw new Error(`Unsupported export version: ${String(f.version)}.`);
  for (const [table, rows] of Object.entries(f.tables)) {
    if (!(USER_TABLES as readonly string[]).includes(table)) throw new Error(`Unknown table in file: ${table}.`);
    if (!Array.isArray(rows)) throw new Error(`Table ${table} is not a list of rows.`);
  }
  return f as ExportFile;
}

/** Keeps each import request well under the server's 1 MB import limit. */
export const IMPORT_BATCH_BYTES = 512 * 1024;

/** Splits rows into batches of at most `maxRows` rows and about `maxBytes` of JSON (a single larger row goes alone). */
export function chunkRows(rows: ExportRow[], maxRows = MAX_IMPORT_ROWS, maxBytes = IMPORT_BATCH_BYTES): ExportRow[][] {
  const out: ExportRow[][] = [];
  let batch: ExportRow[] = [];
  let bytes = 0;
  for (const row of rows) {
    const size = new TextEncoder().encode(JSON.stringify(row)).length + 1;
    if (batch.length && (batch.length >= maxRows || bytes + size > maxBytes)) {
      out.push(batch);
      batch = [];
      bytes = 0;
    }
    batch.push(row);
    bytes += size;
  }
  if (batch.length) out.push(batch);
  return out;
}

/** Imports the tables in dependency order, batch by batch. Returns the rows written and skipped. */
export async function importFile(file: ExportFile, onTable?: (table: string) => void): Promise<{ imported: number; skipped: number }> {
  const total = { imported: 0, skipped: 0 };
  for (const table of USER_TABLES) {
    const rows = file.tables[table] ?? [];
    if (!rows.length) continue;
    onTable?.(table);
    for (const batch of chunkRows(rows)) {
      const res = await api<{ imported: number; skipped: number }>("/api/import", {
        method: "POST", body: JSON.stringify({ version: file.version, table, rows: batch }),
      });
      total.imported += res.imported;
      total.skipped += res.skipped;
    }
  }
  return total;
}

export const logout = () => api<unknown>("/api/auth/logout", { method: "POST" });
