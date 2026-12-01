import { env, SELF } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExportFile, ExportPage, ExportRow } from "@lla/shared";
import { getTableName } from "drizzle-orm";
import { exportPage, USER_TABLES, userTable } from "../src/backup/export";
import {
  BACKUP_QUERY_BUDGET, CRON_QUERY_BUDGET, DEFAULT_PAGES_PER_RUN, pagesPerRun, runBackup, runDaily, type BackupManifest,
} from "../src/backup/cron";
import { MAINTENANCE_QUERY_BUDGET, PRUNE_AFTER_DAYS } from "../src/backup/maintenance";

const BASE = "https://example.com";
let cookie = "";

beforeAll(async () => {
  const res = await SELF.fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: "correct horse" }),
  });
  cookie = (res.headers.get("set-cookie") ?? "").split(";")[0]!;
});

const CONTENT_TABLES = ["grammar_examples", "comparisons", "assessment_items", "grammar_topics"];

async function wipe() {
  for (const t of [...USER_TABLES].reverse()) await env.DB.prepare(`DELETE FROM ${t}`).run();
  for (const t of CONTENT_TABLES) await env.DB.prepare(`DELETE FROM ${t}`).run();
}

beforeEach(async () => {
  await wipe();
  await env.DB.prepare("DELETE FROM backup_state").run();
  await env.DB.prepare("DELETE FROM cron_state").run();
  for (;;) {
    const listed = await env.BACKUPS.list();
    if (!listed.objects.length) break;
    await env.BACKUPS.delete(listed.objects.map((o) => o.key));
  }
});

function call(path: string, init: RequestInit = {}) {
  return SELF.fetch(`${BASE}${path}`, { ...init, headers: { "Content-Type": "application/json", Cookie: cookie, ...(init.headers ?? {}) } });
}
const post = (path: string, body: unknown) => call(path, { method: "POST", body: JSON.stringify(body) });

/** Rows of each user table that belong to the user (mirrors the export filters). */
const USER_FILTER: Record<string, string> = Object.fromEntries(USER_TABLES.map((t) => [t, "1"]));
Object.assign(USER_FILTER, { readings: "source_kind = 'user'", exercises: "origin <> 'seed'", common_mistakes: "target_type = 'item'" });

const T = 1_780_000_000_000;

/** Seed content plus at least one row in every user table, including the mixed ones. */
async function fixture() {
  const stmts = [
    // Content (seed): must not be exported.
    `INSERT INTO grammar_topics (id, slug, category, cefr, title, created_at) VALUES ('topic:articles', 'articles', 'Articles', 'B1', 'Articles', ${T})`,
    `INSERT INTO common_mistakes (id, target_type, target_id, wrong, right, created_at) VALUES ('mistake:articles:0', 'grammar_topic', 'topic:articles', 'a', 'b', ${T})`,
    `INSERT INTO readings (id, title, body, cefr, topic, source_kind, created_at) VALUES ('reading:seed', 'Seed', 'Body.', 'B1', 'Technology', 'ai_generated', ${T})`,
    `INSERT INTO exercises (id, type, target_type, target_id, prompt, answer, origin, validated, created_at) VALUES ('exercise:articles:1', 'cloze', 'topic', 'topic:articles', '{"text":"_"}', '{"accepted":["a"]}', 'seed', 1, ${T})`,
    // User data.
    `INSERT INTO profile (id, timezone, created_at) VALUES ('p1', 'Europe/Madrid', ${T})`,
    `INSERT INTO skill_estimates (id, skill, cefr, score, confidence, source, updated_at, created_at) VALUES ('s1', 'grammar', 'B2', 60, 'medium', 'assessment', ${T}, ${T})`,
    `INSERT INTO skill_estimate_history (id, skill, cefr, score, confidence, source, created_at) VALUES ('h1', 'grammar', 'B2', 60, 'medium', 'assessment', ${T})`,
    `INSERT INTO assessments (id, kind, started_at, finished_at, results, created_at) VALUES ('a1', 'placement', ${T}, ${T}, '{"reading":{"cefr":"B2","score":70}}', ${T})`,
    `INSERT INTO assessment_answers (id, assessment_id, item_id, response, correct, created_at) VALUES ('aa1', 'a1', 'grammar:b1:1', 'x', 1, ${T})`,
    `INSERT INTO study_sessions (id, started_at, ended_at, planned_minutes, actual_minutes, plan, created_at) VALUES ('ss1', ${T}, ${T + 60_000}, 25, 20, '[]', ${T})`,
    `INSERT INTO lexical_items (id, term, lemma, created_at) VALUES ('i1', 'leverage', 'leverage', ${T})`,
    `INSERT INTO lexical_items (id, term, lemma, created_at) VALUES ('i2', 'use', 'use', ${T})`,
    `INSERT INTO senses (id, item_id, definition_en, created_at) VALUES ('se1', 'i1', 'use well', ${T})`,
    `INSERT INTO examples (id, item_id, sense_id, sentence_en, created_at) VALUES ('ex1', 'i1', 'se1', 'We leverage it.', ${T})`,
    `INSERT INTO item_relations (id, item_id, relation, term, related_item_id, created_at) VALUES ('ir1', 'i1', 'synonym', 'use', 'i2', ${T})`,
    `INSERT INTO common_mistakes (id, target_type, target_id, wrong, right, created_at) VALUES ('m1', 'item', 'i1', 'leverage on', 'leverage', ${T})`,
    `INSERT INTO readings (id, title, body, cefr, topic, source_kind, created_at) VALUES ('r-user', 'Mine', 'My text. With ünïcödé.', 'B2', 'Technology', 'user', ${T})`,
    `INSERT INTO reading_progress (id, reading_id, status, position, created_at) VALUES ('rp1', 'r-user', 'done', 3, ${T})`,
    `INSERT INTO reading_progress (id, reading_id, status, position, created_at) VALUES ('rp2', 'reading:seed', 'reading', 1, ${T})`,
    `INSERT INTO exercises (id, type, target_type, target_id, prompt, answer, origin, validated, created_at) VALUES ('exercise:summary:reading:seed', 'open_q', 'reading', 'reading:seed', '{"text":"Sum"}', '{"accepted":[]}', 'template', 1, ${T})`,
    `INSERT INTO exercise_attempts (id, exercise_id, response, created_at) VALUES ('ea1', 'exercise:summary:reading:seed', 'summary', ${T})`,
    `INSERT INTO exercise_attempts (id, exercise_id, response, is_correct, created_at) VALUES ('ea2', 'exercise:articles:1', 'a', 1, ${T})`,
    `INSERT INTO srs_cards (id, item_id, card_type, due, state, created_at) VALUES ('c1', 'i1', 'recall', ${T}, 2, ${T})`,
    `INSERT INTO srs_cards (id, grammar_topic_id, card_type, due, state, created_at) VALUES ('c2', 'topic:articles', 'grammar_cloze', ${T}, 0, ${T})`,
    `INSERT INTO review_logs (id, card_id, rating, reviewed_at, state_before, state_after, created_at) VALUES ('rl1', 'c1', 'good', ${T}, '{"state":"review"}', '{"state":"review"}', ${T})`,
    `INSERT INTO error_events (id, skill, error_tag, created_at) VALUES ('ee1', 'grammar', 'grammar.articles', ${T})`,
    `INSERT INTO activity_log (id, module, activity_type, duration_s, score, created_at) VALUES ('al1', 'reviews', 'review', 12, 0.5, ${T})`,
    `INSERT INTO ai_interactions (id, provider, purpose, status, created_at) VALUES ('ai1', 'null', 'test', 'unavailable', ${T})`,
  ];
  await env.DB.batch(stmts.map((s) => env.DB.prepare(s)));
}

async function exportAll(): Promise<ExportFile> {
  const tables: Record<string, ExportRow[]> = {};
  for (const table of USER_TABLES) {
    tables[table] = [];
    let cursor: string | undefined;
    do {
      const res = await call(`/api/export?table=${table}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
      expect(res.status).toBe(200);
      const page = (await res.json()) as ExportPage;
      tables[table]!.push(...page.rows);
      cursor = page.nextCursor;
    } while (cursor);
  }
  return { version: 1, exportedAt: new Date().toISOString(), tables };
}

async function importAll(file: ExportFile) {
  for (const table of USER_TABLES) {
    const rows = file.tables[table]!;
    if (!rows.length) continue;
    const res = await post("/api/import", { version: 1, table, rows });
    expect(res.status, table).toBe(200);
  }
}

const counts = async () => {
  const out: Record<string, number> = {};
  for (const t of USER_TABLES) out[t] = (await env.DB.prepare(`SELECT count(*) AS n FROM ${t}`).first<{ n: number }>())!.n;
  return out;
};

describe("USER_TABLES", () => {
  it("maps each name to its schema table and classifies every table in the database", async () => {
    for (const t of USER_TABLES) expect(getTableName(userTable(t))).toBe(t);
    const { results } = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_%' ESCAPE '\\' AND name <> 'd1_migrations'",
    ).all<{ name: string }>();
    const infra = ["login_attempts", "review_idempotency", "backup_state", "cron_state"];
    const known = new Set<string>([...USER_TABLES, ...CONTENT_TABLES, ...infra]);
    // A new table must be classified here (and exported if it holds user data).
    expect(results.map((r) => r.name).filter((n) => !known.has(n))).toEqual([]);
  });
});

describe("export / import", () => {
  it("requires a session", async () => {
    expect((await SELF.fetch(`${BASE}/api/export?table=profile`)).status).toBe(401);
  });

  it("exports only user rows and restores them into an emptied database", async () => {
    await fixture();
    const file = await exportAll();
    expect(file.tables.readings!.map((r) => r.id)).toEqual(["r-user"]);
    expect(file.tables.exercises!.map((r) => r.id)).toEqual(["exercise:summary:reading:seed"]);
    expect(file.tables.common_mistakes!.map((r) => r.id)).toEqual(["m1"]);
    const before = await counts();
    expect(Object.values(before).every((n) => n > 0)).toBe(true);

    // Wipe user data (seed content stays, as after a fresh `pnpm seed`), then restore.
    for (const t of [...USER_TABLES].reverse()) await env.DB.prepare(`DELETE FROM ${t} WHERE ${USER_FILTER[t]}`).run();
    for (const table of USER_TABLES) {
      const rows = file.tables[table]!;
      if (!rows.length) continue;
      const res = await post("/api/import", { version: 1, table, rows });
      expect(res.status, table).toBe(200);
    }
    expect(await counts()).toEqual(before);
    const again = await exportAll();
    expect(again.tables).toEqual(file.tables);
  });

  it("pages by id with a cursor", async () => {
    await env.DB.prepare(`
      WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 501)
      INSERT INTO activity_log (id, module, activity_type, created_at) SELECT printf('al%04d', i), 'reviews', 'review', ${T} FROM n`).run();
    const p1 = await exportPage(env.DB, "activity_log");
    expect(p1.rows).toHaveLength(500);
    expect(p1.nextCursor).toBe("al0500");
    const p2 = await exportPage(env.DB, "activity_log", p1.nextCursor);
    expect(p2.rows.map((r) => r.id)).toEqual(["al0501"]);
    expect(p2.nextCursor).toBeUndefined();
  });

  it("validates the export request", async () => {
    expect((await call("/api/export?table=grammar_topics")).status).toBe(400);
    expect((await call("/api/export")).status).toBe(400);
  });

  it("validates the import version, table and columns", async () => {
    const row = { id: "al1", module: "reviews", activity_type: "review", created_at: T };
    expect((await post("/api/import", { version: 2, table: "activity_log", rows: [row] })).status).toBe(400);
    expect((await post("/api/import", { version: 1, table: "grammar_topics", rows: [row] })).status).toBe(400);
    expect((await post("/api/import", { version: 1, table: "activity_log", rows: [{ ...row, "x; DROP TABLE profile": 1 }] })).status).toBe(400);
    expect((await post("/api/import", { version: 1, table: "activity_log", rows: [{ module: "reviews" }] })).status).toBe(400);
    expect((await post("/api/import", { version: 1, table: "profile", rows: [{ id: "p1" }, { id: "p2" }] })).status).toBe(400);
    const ok = await post("/api/import", { version: 1, table: "activity_log", rows: [row] });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ imported: 1, skipped: 0 });
  });

  it("validates imported profile settings like the settings form (400, nothing written)", async () => {
    await call("/api/settings");
    const row = { id: "p9", timezone: "Europe/Madrid", request_retention: 0.9, new_cards_per_day: 10, daily_minutes: 25, created_at: T };
    for (const bad of [{ timezone: "Mars/Olympus" }, { request_retention: 0.5 }, { new_cards_per_day: 99 }, { new_cards_per_day: 2.5 }, { daily_minutes: 0 }]) {
      const res = await post("/api/import", { version: 1, table: "profile", rows: [{ ...row, ...bad }] });
      expect(res.status, JSON.stringify(bad)).toBe(400);
    }
    expect((await env.DB.prepare("SELECT timezone FROM profile").all()).results).toEqual([{ timezone: "Europe/Madrid" }]);
    expect((await call("/api/dashboard?minutes=25")).status).toBe(200);
    expect((await post("/api/import", { version: 1, table: "profile", rows: [{ ...row, timezone: "America/New_York" }] })).status).toBe(200);
  });

  it("accepts an import batch above the global 64 KB write limit", async () => {
    const body = "x".repeat(100_000);
    const row = { id: "r-big", title: "Big", body, cefr: "B1", topic: "Technology", source_kind: "user", word_count: 1, created_at: T };
    expect((await post("/api/import", { version: 1, table: "readings", rows: [row] })).status).toBe(200);
  });

  it("restores the profile into the existing singleton row", async () => {
    await fixture();
    const file = await exportAll();
    for (const t of [...USER_TABLES].reverse()) await env.DB.prepare(`DELETE FROM ${t} WHERE ${USER_FILTER[t]}`).run();
    // Opening the app on the fresh database creates a default profile (random id) and 7 default estimates.
    expect((await call("/api/settings")).status).toBe(200);
    await env.DB.prepare("UPDATE profile SET timezone = 'UTC', request_retention = 0.8").run();
    await importAll(file);
    const { results } = await env.DB.prepare("SELECT id, timezone, request_retention FROM profile").all();
    expect(results).toEqual([{ id: "p1", timezone: "Europe/Madrid", request_retention: 0.9 }]);
    // Default estimates are adopted by skill: one row per skill, with the imported grammar estimate.
    const grammar = await env.DB.prepare("SELECT id, cefr FROM skill_estimates WHERE skill = 'grammar'").all();
    expect(grammar.results).toEqual([{ id: "s1", cefr: "B2" }]);
    expect((await env.DB.prepare("SELECT count(*) AS n FROM skill_estimates").first<{ n: number }>())!.n).toBe(7);
    const s = (await (await call("/api/settings")).json()) as { timezone: string; requestRetention: number };
    expect(s).toMatchObject({ timezone: "Europe/Madrid", requestRetention: 0.9 });
  });

  it("merges without deleting rows created after the export", async () => {
    await fixture();
    const file = await exportAll();
    // After the export: a new review of an exported card, and an edit of an exported item.
    await env.DB.prepare(`INSERT INTO review_logs (id, card_id, rating, reviewed_at, created_at) VALUES ('rl-new', 'c1', 'good', ${T + 1}, ${T + 1})`).run();
    await env.DB.prepare("UPDATE lexical_items SET notes = 'edited' WHERE id = 'i1'").run();
    await importAll(file);
    expect(await env.DB.prepare("SELECT id FROM review_logs WHERE id = 'rl-new'").first()).not.toBeNull();
    expect((await env.DB.prepare("SELECT count(*) AS n FROM senses").first<{ n: number }>())!.n).toBe(1);
    // Rows in the file win over their current version.
    expect((await env.DB.prepare("SELECT notes FROM lexical_items WHERE id = 'i1'").first<{ notes: string | null }>())!.notes).toBeNull();
  });

  it("skips rows that clash with a different entry or whose parent is missing", async () => {
    await fixture();
    const item = { id: "i-other", term: "leverage", lemma: "leverage", created_at: T };
    const res = await post("/api/import", { version: 1, table: "lexical_items", rows: [item] });
    expect(await res.json()).toEqual({ imported: 0, skipped: 1 });
    const sense = { id: "se-other", item_id: "i-other", created_at: T };
    const res2 = await post("/api/import", { version: 1, table: "senses", rows: [sense] });
    expect(await res2.json()).toEqual({ imported: 0, skipped: 1 });
    expect(await env.DB.prepare("SELECT id FROM lexical_items WHERE id = 'i-other'").first()).toBeNull();
  });

  it("skips seed rows in mixed tables", async () => {
    const reading = { id: "reading:x", title: "S", body: "B.", cefr: "B1", topic: "Technology", source_kind: "ai_generated", created_at: T };
    const exercise = { id: "exercise:x", type: "cloze", target_type: "topic", target_id: "t", prompt: "{}", answer: "{}", origin: "seed", created_at: T };
    const mistake = { id: "mistake:x", target_type: "grammar_topic", target_id: "t", wrong: "a", right: "b", created_at: T };
    for (const [table, row] of [["readings", reading], ["exercises", exercise], ["common_mistakes", mistake]] as const) {
      const res = await post("/api/import", { version: 1, table, rows: [row] });
      expect(await res.json(), table).toEqual({ imported: 0, skipped: 1 });
    }
    expect((await env.DB.prepare("SELECT count(*) AS n FROM readings").first<{ n: number }>())!.n).toBe(0);
  });
});

/** D1 wrapper that counts prepared statements (each is one query against the per-invocation limit). */
function countingDb(): { db: D1Database; count: () => number; reset: () => void } {
  let n = 0;
  const db = new Proxy(env.DB, {
    get(target, prop) {
      const v = Reflect.get(target, prop, target);
      if (prop === "prepare") return (q: string) => { n++; return target.prepare(q); };
      return typeof v === "function" ? v.bind(target) : v;
    },
  });
  return { db, count: () => n, reset: () => { n = 0; } };
}

const objectKeys = async (prefix: string) => {
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const l = await env.BACKUPS.list({ prefix, cursor });
    keys.push(...l.objects.map((o) => o.key));
    cursor = l.truncated ? l.cursor : undefined;
  } while (cursor);
  return keys.sort();
};

/** Runs the backup step until the set for `now` is complete; returns the statements used per run. */
async function backupUntilDone(now: Date, max = 40) {
  const { db, count, reset } = countingDb();
  const perRun: number[] = [];
  for (let i = 0; i < max; i++) {
    reset();
    const done = await runBackup({ DB: db, BACKUPS: env.BACKUPS }, now);
    perRun.push(count());
    if (done) return perRun;
  }
  throw new Error("backup did not complete");
}

describe("chunked R2 backup", () => {
  it("completes a set over several bounded runs and writes the manifest last", async () => {
    await fixture();
    await env.DB.prepare(`
      WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 1201)
      INSERT INTO activity_log (id, module, activity_type, created_at) SELECT printf('ax%04d', i), 'reviews', 'review', ${T} FROM n`).run();
    const now = new Date("2026-02-01T03:00:00Z");
    const { db, count } = countingDb();
    expect(await runBackup({ DB: db, BACKUPS: env.BACKUPS }, now)).toBe(false);
    expect(count()).toBeLessThanOrEqual(BACKUP_QUERY_BUDGET);
    expect(await env.BACKUPS.head("backups/2026-02-01/manifest.json")).toBeNull();

    const perRun = await backupUntilDone(now);
    expect(perRun.length).toBeGreaterThan(1);
    expect(Math.max(...perRun)).toBeLessThanOrEqual(BACKUP_QUERY_BUDGET);

    const manifest = (await (await env.BACKUPS.get("backups/2026-02-01/manifest.json"))!.json()) as BackupManifest;
    expect(manifest.version).toBe(1);
    expect(Object.keys(manifest.tables)).toEqual([...USER_TABLES]);
    expect(manifest.tables.activity_log!.rows).toBe(1202);
    expect(manifest.tables.activity_log!.chunks).toEqual([
      "backups/2026-02-01/activity_log-0.json", "backups/2026-02-01/activity_log-1.json", "backups/2026-02-01/activity_log-2.json",
    ]);
    // Chunks reassemble the full export.
    const rows = [];
    for (const k of manifest.tables.lexical_items!.chunks) rows.push(...((await (await env.BACKUPS.get(k))!.json()) as { rows: unknown[] }).rows);
    expect(rows).toEqual((await exportPage(env.DB, "lexical_items")).rows);

    // Further runs the same day do nothing.
    const again = countingDb();
    expect(await runBackup({ DB: again.db, BACKUPS: env.BACKUPS }, new Date(now.getTime() + 600_000))).toBe(true);
    expect(again.count()).toBeLessThanOrEqual(2);
  });

  it("spends the run's page budget on the current table first", async () => {
    await env.DB.prepare(`
      WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 4001)
      INSERT INTO activity_log (id, module, activity_type, created_at) SELECT printf('ay%04d', i), 'reviews', 'review', ${T} FROM n`).run();
    const idx = USER_TABLES.indexOf("activity_log");
    await env.DB.prepare(
      "INSERT INTO backup_state (id, date, table_idx, cursor, progress, started_at) VALUES ('current', '2026-02-01', ?1, NULL, '{}', ?2)",
    ).bind(idx, T).run();
    const { db, count } = countingDb();
    expect(await runBackup({ DB: db, BACKUPS: env.BACKUPS }, new Date("2026-02-01T03:00:00Z"))).toBe(false);
    expect(count()).toBeLessThanOrEqual(BACKUP_QUERY_BUDGET);
    const st = (await env.DB.prepare("SELECT table_idx, cursor, progress FROM backup_state").first<{ table_idx: number; cursor: string; progress: string }>())!;
    const prog = JSON.parse(st.progress) as Record<string, { rows: number; chunks: string[] }>;
    expect(prog.activity_log!.chunks.length).toBeGreaterThanOrEqual(3);
    expect(prog.activity_log!.rows).toBe(prog.activity_log!.chunks.length * 500);
    expect(st.table_idx).toBe(idx);
    expect(st.cursor).toBe(`ay${String(prog.activity_log!.rows).padStart(4, "0")}`);
    expect(await objectKeys("backups/2026-02-01/")).toEqual(prog.activity_log!.chunks.slice().sort());
  });

  it("reads 3 pages per run by default and up to BACKUP_PAGES_PER_RUN (1-6) when set", async () => {
    expect(DEFAULT_PAGES_PER_RUN).toBe(3);
    expect(BACKUP_QUERY_BUDGET).toBe(9);
    expect(pagesPerRun({})).toBe(3);
    expect(pagesPerRun({ BACKUP_PAGES_PER_RUN: "6" })).toBe(6);
    expect(pagesPerRun({ BACKUP_PAGES_PER_RUN: "1" })).toBe(1);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const bad of ["0", "7", "2.5", "x", ""]) expect(pagesPerRun({ BACKUP_PAGES_PER_RUN: bad })).toBe(3);
    expect(warn).toHaveBeenCalledTimes(5);
    warn.mockRestore();

    await env.DB.prepare(`
      WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 4001)
      INSERT INTO activity_log (id, module, activity_type, created_at) SELECT printf('az%04d', i), 'reviews', 'review', ${T} FROM n`).run();
    const idx = USER_TABLES.indexOf("activity_log");
    const chunksAfterRun = async (pages?: string) => {
      await env.DB.prepare("DELETE FROM backup_state").run();
      await env.DB.prepare(
        "INSERT INTO backup_state (id, date, table_idx, cursor, progress, started_at) VALUES ('current', '2026-02-01', ?1, NULL, '{}', ?2)",
      ).bind(idx, T).run();
      const { db, count } = countingDb();
      await runBackup({ DB: db, BACKUPS: env.BACKUPS, ...(pages ? { BACKUP_PAGES_PER_RUN: pages } : {}) }, new Date("2026-02-01T03:00:00Z"));
      expect(count()).toBeLessThanOrEqual(BACKUP_QUERY_BUDGET);
      const st = (await env.DB.prepare("SELECT progress FROM backup_state").first<{ progress: string }>())!;
      return (JSON.parse(st.progress) as Record<string, { chunks: string[] }>).activity_log!.chunks.length;
    };
    expect(await chunksAfterRun()).toBe(3);
    expect(await chunksAfterRun("6")).toBe(6);
    expect(await chunksAfterRun("1")).toBe(1);
  });

  it("moves through several small tables in one run", async () => {
    await fixture();
    const { db } = countingDb();
    await runBackup({ DB: db, BACKUPS: env.BACKUPS }, new Date("2026-02-01T03:00:00Z"));
    const st = (await env.DB.prepare("SELECT table_idx FROM backup_state").first<{ table_idx: number }>())!;
    expect(st.table_idx).toBeGreaterThanOrEqual(DEFAULT_PAGES_PER_RUN);
  });

  it("keeps the 14 newest complete sets and drops older incomplete ones", async () => {
    const day = (d: number) => `2026-01-${String(d).padStart(2, "0")}`;
    for (let d = 1; d <= 15; d++) {
      await env.BACKUPS.put(`backups/${day(d)}/profile-0.json`, "{}");
      await env.BACKUPS.put(`backups/${day(d)}/manifest.json`, "{}");
    }
    // An abandoned set older than the 14 kept ones, and one inside the kept range.
    await env.BACKUPS.put(`backups/${day(1)}x/profile-0.json`, "{}");
    await env.BACKUPS.put("backups/2025-12-31/profile-0.json", "{}");
    await env.BACKUPS.put(`backups/${day(10)}-partial/profile-0.json`, "{}");
    await backupUntilDone(new Date("2026-02-01T03:00:00Z"));
    const manifests = (await objectKeys("backups/")).filter((k) => k.endsWith("/manifest.json"));
    expect(manifests).toHaveLength(14);
    expect(manifests[0]).toBe(`backups/${day(3)}/manifest.json`);
    expect(manifests.at(-1)).toBe("backups/2026-02-01/manifest.json");
    expect(await objectKeys(`backups/${day(1)}/`)).toEqual([]);
    expect(await objectKeys(`backups/${day(2)}/`)).toEqual([]);
    expect(await objectKeys("backups/2025-12-31/")).toEqual([]);
  });

  it("resumes an unfinished set on a later day before starting a new one", async () => {
    await fixture();
    await runBackup(env, new Date("2026-02-01T03:00:00Z"));
    await backupUntilDone(new Date("2026-02-02T03:00:00Z"));
    expect(await env.BACKUPS.head("backups/2026-02-01/manifest.json")).not.toBeNull();
    expect(await env.BACKUPS.head("backups/2026-02-02/manifest.json")).toBeNull();
    await backupUntilDone(new Date("2026-02-02T03:10:00Z"));
    expect(await env.BACKUPS.head("backups/2026-02-02/manifest.json")).not.toBeNull();
  });

  it("does nothing without a binding", async () => {
    const { db, count } = countingDb();
    await expect(runBackup({ DB: db, BACKUPS: undefined }, new Date())).resolves.toBe(true);
    expect(count()).toBe(0);
  });
});

describe("runDaily", () => {
  const DAY = 86_400_000;
  const n = async (sql: string) => (await env.DB.prepare(sql).first<{ n: number }>())!.n;

  it("snapshots and prunes once per local day, within the cron statement budget", async () => {
    await call("/api/profile");
    await env.DB.prepare("DELETE FROM skill_estimate_history").run();
    await env.DB.prepare("DELETE FROM review_idempotency").run();
    await env.DB.prepare("DELETE FROM login_attempts").run();
    const now = new Date("2026-02-01T03:00:00Z");
    const old = now.getTime() - (PRUNE_AFTER_DAYS + 1) * DAY;
    const recent = now.getTime() - DAY;
    await env.DB.batch([
      env.DB.prepare("INSERT INTO review_idempotency (key, card_id, created_at) VALUES ('old', 'c', ?1), ('new', 'c', ?2)").bind(old, recent),
      env.DB.prepare("INSERT INTO login_attempts (id, at, ok) VALUES ('l-old', ?1, 1), ('l-new', ?2, 0)").bind(old, recent),
    ]);

    const { db, count, reset } = countingDb();
    const cronEnv = { ...env, DB: db };
    await runDaily(cronEnv, now);
    expect(count()).toBeLessThanOrEqual(CRON_QUERY_BUDGET);
    expect(await n("SELECT count(*) AS n FROM skill_estimate_history")).toBe(7);
    expect((await env.DB.prepare("SELECT key FROM review_idempotency").all()).results).toEqual([{ key: "new" }]);
    expect((await env.DB.prepare("SELECT id FROM login_attempts").all()).results).toEqual([{ id: "l-new" }]);

    // Later runs the same night skip the daily steps (2 statements to find out).
    await env.DB.prepare("INSERT INTO review_idempotency (key, card_id, created_at) VALUES ('old2', 'c', ?1)").bind(old).run();
    const { db: db2, count: count2 } = countingDb();
    await runDaily({ ...env, DB: db2, BACKUPS: undefined }, new Date(now.getTime() + 600_000));
    expect(count2()).toBeLessThanOrEqual(2);
    expect(await n("SELECT count(*) AS n FROM review_idempotency WHERE key = 'old2'")).toBe(1);

    // The next night prunes again.
    reset();
    await runDaily({ ...cronEnv, BACKUPS: undefined }, new Date(now.getTime() + DAY));
    expect(count()).toBeLessThanOrEqual(MAINTENANCE_QUERY_BUDGET);
    expect(await n("SELECT count(*) AS n FROM review_idempotency WHERE key = 'old2'")).toBe(0);
    expect(await n("SELECT count(*) AS n FROM skill_estimate_history")).toBe(14);
  });


  it("runs every step and rethrows failures together", async () => {
    await call("/api/profile");
    const bucket = new Proxy(env.BACKUPS, {
      get: (t, p) => (p === "put" ? () => Promise.reject(new Error("r2 down")) : (Reflect.get(t, p, t) as Function).bind(t)),
    });
    const broken = { ...env, BACKUPS: bucket };
    await expect(runDaily(broken, new Date())).rejects.toBeInstanceOf(AggregateError);
    expect((await env.DB.prepare("SELECT count(*) AS n FROM skill_estimate_history").first<{ n: number }>())!.n).toBeGreaterThan(0);
  });
});
