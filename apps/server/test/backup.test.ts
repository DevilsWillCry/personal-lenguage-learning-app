import { env, SELF } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ExportFile, ExportPage, ExportRow } from "@lla/shared";
import { getTableName } from "drizzle-orm";
import { exportPage, USER_TABLES, userTable } from "../src/backup/export";
import { runBackup } from "../src/backup/cron";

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
  const listed = await env.BACKUPS.list();
  if (listed.objects.length) await env.BACKUPS.delete(listed.objects.map((o) => o.key));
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
    const infra = ["login_attempts", "review_idempotency"];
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
    const ok = await post("/api/import", { version: 1, table: "activity_log", rows: [row] });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ imported: 1 });
  });

  it("accepts an import batch above the global 64 KB write limit", async () => {
    const body = "x".repeat(100_000);
    const row = { id: "r-big", title: "Big", body, cefr: "B1", topic: "Technology", source_kind: "user", word_count: 1, created_at: T };
    expect((await post("/api/import", { version: 1, table: "readings", rows: [row] })).status).toBe(200);
  });
});

describe("runBackup", () => {
  const key = (d: string) => `backups/app-${d}.json`;

  it("writes today's export and keeps the newest 14", async () => {
    await fixture();
    for (let d = 1; d <= 15; d++) await env.BACKUPS.put(key(`2026-01-${String(d).padStart(2, "0")}`), "{}");
    await runBackup(env, new Date("2026-02-01T03:00:00Z"));
    const keys = (await env.BACKUPS.list({ prefix: "backups/" })).objects.map((o) => o.key).sort();
    expect(keys).toHaveLength(14);
    expect(keys).not.toContain(key("2026-01-01"));
    expect(keys.at(-1)).toBe(key("2026-02-01"));
    const file = (await (await env.BACKUPS.get(key("2026-02-01")))!.json()) as ExportFile;
    expect(file.version).toBe(1);
    expect(file.tables.lexical_items).toHaveLength(2);
    expect(Object.keys(file.tables).sort()).toEqual([...USER_TABLES].sort());
  });

  it("does nothing without a binding", async () => {
    await expect(runBackup({ ...env, BACKUPS: undefined }, new Date())).resolves.toBeUndefined();
  });
});
