import { afterEach, describe, expect, it, vi } from "vitest";
import { USER_TABLES, type ExportFile } from "@lla/shared";
import { chunkRows, exportAll, exportFileName, importFile, parseExportFile } from "./progress";

afterEach(() => vi.restoreAllMocks());

describe("chunkRows", () => {
  it("splits by row count and by size, keeping an oversized row alone", () => {
    const rows = Array.from({ length: 5 }, (_, i) => ({ id: `r${i}` }));
    expect(chunkRows(rows, 2).map((b) => b.length)).toEqual([2, 2, 1]);
    const big = { id: "big", body: "x".repeat(200) };
    expect(chunkRows([{ id: "a" }, big, { id: "b" }], 500, 100).map((b) => b.map((r) => r.id))).toEqual([["a"], ["big"], ["b"]]);
  });
});

describe("parseExportFile", () => {
  it("accepts a version 1 file and rejects others", () => {
    expect(parseExportFile(JSON.stringify({ version: 1, exportedAt: "x", tables: { profile: [] } })).version).toBe(1);
    expect(() => parseExportFile("nope")).toThrow("not valid JSON");
    expect(() => parseExportFile(JSON.stringify({ version: 2, tables: {} }))).toThrow("Unsupported export version");
    expect(() => parseExportFile(JSON.stringify({ version: 1, tables: { grammar_topics: [] } }))).toThrow("Unknown table");
  });
});

it("names the file by local date", () => {
  expect(exportFileName(new Date(2026, 10, 30, 23, 59))).toBe("lla-export-2026-11-30.json");
});

it("exports every table following cursors", async () => {
  const urls: string[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = String(input);
    urls.push(url);
    const page = url.includes("table=profile&cursor=p1")
      ? { rows: [{ id: "p2" }] }
      : url.includes("table=profile") ? { rows: [{ id: "p1" }], nextCursor: "p1" } : { rows: [] };
    return new Response(JSON.stringify(page), { status: 200 });
  });
  const file = await exportAll();
  expect(file.version).toBe(1);
  expect(file.tables.profile).toEqual([{ id: "p1" }, { id: "p2" }]);
  expect(Object.keys(file.tables)).toEqual([...USER_TABLES]);
  expect(urls).toHaveLength(USER_TABLES.length + 1);
});

it("imports tables in dependency order, skipping empty ones", async () => {
  const sent: string[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (_input, init) => {
    const body = JSON.parse(String(init?.body)) as { table: string; rows: unknown[]; version: number };
    sent.push(`${body.table}:${body.rows.length}:v${body.version}`);
    return new Response(JSON.stringify({ imported: body.rows.length - 1, skipped: 1 }), { status: 200 });
  });
  const file: ExportFile = { version: 1, exportedAt: "x", tables: { review_logs: [{ id: "l" }], lexical_items: [{ id: "i" }, { id: "j" }], senses: [] } };
  expect(await importFile(file)).toEqual({ imported: 1, skipped: 2 });
  expect(sent).toEqual(["lexical_items:2:v1", "review_logs:1:v1"]);
});
