import { env, SELF } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GRAMMAR_CATEGORIES, type GrammarDetail, type GrammarIndex } from "@lla/shared";
import { accuracySql } from "../src/grammar/routes";
import { buildSeedStatements, type ContentFile } from "../src/seed/build";

const BASE = "https://example.com";
let cookie = "";

// The real content: the 14-category requirement is about what ships.
type Glob = (pattern: string, opts: { query: string; import: string; eager: true }) => Record<string, string>;
const raw = (import.meta as unknown as { glob: Glob }).glob("../../../content/{grammar,comparisons}/*", { query: "?raw", import: "default", eager: true });
const files: ContentFile[] = Object.entries(raw).map(([p, content]) => ({ path: p.replace(/^(\.\.\/)+/, ""), content }));

beforeAll(async () => {
  for (const s of buildSeedStatements(files)) await env.DB.prepare(s).run();
  const res = await SELF.fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: "correct horse" }),
  });
  cookie = (res.headers.get("set-cookie") ?? "").split(";")[0]!;
});

beforeEach(async () => {
  for (const t of ["exercise_attempts", "error_events", "srs_cards", "skill_estimates"]) await env.DB.prepare(`DELETE FROM ${t}`).run();
});

function call(path: string, init: RequestInit = {}) {
  return SELF.fetch(`${BASE}${path}`, { ...init, headers: { "Content-Type": "application/json", Cookie: cookie, ...(init.headers ?? {}) } });
}
const post = (path: string, body?: unknown) => call(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
const count = async (sql: string, ...args: unknown[]) => (await env.DB.prepare(sql).bind(...args).first<{ n: number }>())!.n;

describe("GET /api/grammar", () => {
  it("returns all 14 categories with topics", async () => {
    const body = (await (await call("/api/grammar")).json()) as GrammarIndex;
    expect(body.categories.map((c) => c.category)).toEqual([...GRAMMAR_CATEGORIES]);
    expect(body.categories.every((c) => c.topics.length > 0)).toBe(true);
    const t = body.categories[0]!.topics[0]!;
    expect(t).toMatchObject({ inSrs: false, accuracy: null });
  });

  it("filters by category and cefr, and rejects bad filters", async () => {
    const one = (await (await call("/api/grammar?category=Modal%20Verbs")).json()) as GrammarIndex;
    expect(one.categories.map((c) => c.category)).toEqual(["Modal Verbs"]);
    const none = (await (await call("/api/grammar?cefr=A1&category=Modal%20Verbs")).json()) as GrammarIndex;
    expect(none.categories.flatMap((c) => c.topics).every((t) => t.cefr === "A1")).toBe(true);
    expect((await call("/api/grammar?category=Nope")).status).toBe(400);
  });

  it("requires a session", async () => {
    expect((await SELF.fetch(`${BASE}/api/grammar`)).status).toBe(401);
  });
});

describe("GET /api/grammar/:slug", () => {
  it("returns the topic with exercises, never the accepted answers", async () => {
    const res = await call("/api/grammar/modal-verbs");
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toContain("accepted");
    const d = JSON.parse(text) as GrammarDetail;
    expect(d.topic.slug).toBe("modal-verbs");
    expect(d.examples.length).toBeGreaterThan(0);
    expect(d.mistakes.length).toBeGreaterThan(0);
    expect(d.exercises.length).toBeGreaterThan(3);
    expect(d.exercises.every((e) => e.id.startsWith("exercise:modal-verbs:") && !("answer" in e))).toBe(true);
    expect(d.freeProduction?.text).toBeTruthy();
    expect(d.inSrs).toBe(false);
  });

  it("404s on unknown and 400s on malformed slugs", async () => {
    expect((await call("/api/grammar/ghost")).status).toBe(404);
    expect((await call("/api/grammar/Bad_Slug")).status).toBe(400);
  });
});

describe("POST /api/grammar/:slug/srs", () => {
  it("creates one grammar_cloze card; the second call is a 200 no-op", async () => {
    expect((await post("/api/grammar/modal-verbs/srs")).status).toBe(201);
    expect((await post("/api/grammar/modal-verbs/srs")).status).toBe(200);
    expect(await count("SELECT COUNT(*) AS n FROM srs_cards WHERE grammar_topic_id = 'topic:modal-verbs' AND card_type = 'grammar_cloze'")).toBe(1);
    const d = (await (await call("/api/grammar/modal-verbs")).json()) as GrammarDetail;
    expect(d.inSrs).toBe(true);
    const idx = (await (await call("/api/grammar")).json()) as GrammarIndex;
    expect(idx.categories.flatMap((c) => c.topics).find((t) => t.slug === "modal-verbs")?.inSrs).toBe(true);
  });

  it("404s on an unknown topic", async () => {
    expect((await post("/api/grammar/ghost/srs")).status).toBe(404);
  });
});

describe("grammar exercise attempts (generic route)", () => {
  async function firstGraded() {
    const d = (await (await call("/api/grammar/modal-verbs")).json()) as GrammarDetail;
    const ex = d.exercises[0]!;
    const row = (await env.DB.prepare("SELECT answer, cefr FROM exercises WHERE id = ?").bind(ex.id).first<{ answer: string; cefr: string | null }>())!;
    return { ex, answer: JSON.parse(row.answer) as { accepted: string[]; errorTag?: string }, cefr: row.cefr };
  }

  it("seeds grammar exercises with the topic's CEFR", async () => {
    expect((await firstGraded()).cefr).toBe("B1");
  });

  it("a wrong attempt records an error_event with the exercise's errorTag and moves the grammar skill", async () => {
    const { ex, answer } = await firstGraded();
    const res = await post(`/api/exercises/${encodeURIComponent(ex.id)}/attempt`, { response: "zzz definitely wrong" });
    expect(await res.json()).toMatchObject({ isCorrect: false, correctAnswer: answer.accepted[0] });
    const ev = await env.DB.prepare("SELECT skill, error_tag, target_id FROM error_events").first<{ skill: string; error_tag: string; target_id: string }>();
    expect(ev).toMatchObject({ skill: "grammar", error_tag: answer.errorTag, target_id: ex.id });
    expect(await count("SELECT COUNT(*) AS n FROM skill_estimates WHERE skill = 'grammar'")).toBe(1);
  });

  it("grades exactly: a near-miss inflection fails, the accepted answer passes", async () => {
    const { ex, answer } = await firstGraded();
    const right = answer.accepted[0]!;
    expect(((await (await post(`/api/exercises/${encodeURIComponent(ex.id)}/attempt`, { response: `${right}s` })).json()) as { isCorrect: boolean }).isCorrect).toBe(false);
    expect(((await (await post(`/api/exercises/${encodeURIComponent(ex.id)}/attempt`, { response: right })).json()) as { isCorrect: boolean }).isCorrect).toBe(true);
    const idx = (await (await call("/api/grammar")).json()) as GrammarIndex;
    expect(idx.categories.flatMap((c) => c.topics).find((t) => t.slug === "modal-verbs")?.accuracy).toBe(0.5);
  });

  it("free production is saved and self-assessed", async () => {
    const d = (await (await call("/api/grammar/modal-verbs")).json()) as GrammarDetail;
    const res = await post(`/api/exercises/${encodeURIComponent(d.freeProduction!.id)}/attempt`, { response: "I could help.", selfRating: "good" });
    expect(await res.json()).toMatchObject({ isCorrect: null });
    expect(await count("SELECT COUNT(*) AS n FROM exercise_attempts WHERE is_correct IS NULL AND self_rating = 'good'")).toBe(1);
  });
});

describe("recent accuracy window", () => {
  async function insert(exId: string, ok: number, createdAt: number) {
    await env.DB.prepare("INSERT INTO exercise_attempts (id, exercise_id, response, is_correct, created_at) VALUES (?, ?, 'x', ?, ?)")
      .bind(crypto.randomUUID(), exId, ok, createdAt).run();
  }
  const accuracyOf = async (slug: string) =>
    ((await (await call("/api/grammar")).json()) as GrammarIndex).categories.flatMap((c) => c.topics).find((t) => t.slug === slug)?.accuracy;

  it("uses only the latest 10 attempts per topic and ignores attempts outside the window", async () => {
    const d = (await (await call("/api/grammar/modal-verbs")).json()) as GrammarDetail;
    const id = d.exercises[0]!.id;
    const now = Date.now();
    await insert(id, 1, now - 40 * 24 * 3600 * 1000); // too old: ignored
    for (let i = 0; i < 10; i++) await insert(id, 0, now - 20 * 24 * 3600 * 1000 + i); // older, wrong
    for (let i = 0; i < 10; i++) await insert(id, i < 5 ? 1 : 0, now - 1000 + i); // latest 10: 5 right
    expect(await accuracyOf("modal-verbs")).toBe(0.5);
  });

  it("a busy topic does not crowd out another one", async () => {
    const d = (await (await call("/api/grammar/modal-verbs")).json()) as GrammarDetail;
    const other = (await (await call("/api/grammar/conditionals")).json()) as GrammarDetail;
    const now = Date.now();
    await insert(other.exercises[0]!.id, 1, now - 5 * 24 * 3600 * 1000);
    for (let i = 0; i < 400; i++) await insert(d.exercises[0]!.id, 0, now - 1000 + i);
    expect(await accuracyOf("conditionals")).toBe(1);
    expect(await accuracyOf("modal-verbs")).toBe(0);
  });

  it("the accuracy query is served by the created_at index", async () => {
    const plan = await env.DB.prepare(`EXPLAIN QUERY PLAN ${accuracySql(0)}`).all<{ detail: string }>();
    expect(plan.results.map((r) => r.detail).join("\n")).toContain("exercise_attempts_created_idx");
  });
});

describe("comparisons", () => {
  it("lists the comparisons", async () => {
    const list = (await (await call("/api/comparisons")).json()) as { slug: string; a: string; b: string }[];
    expect(list.length).toBe(10);
    expect(list.find((c) => c.slug === "would-vs-could")).toMatchObject({ a: "would", b: "could" });
  });

  it("returns contrastive pairs and linked topics", async () => {
    const c = (await (await call("/api/comparisons/would-vs-could")).json()) as {
      pairs: { a: string; b: string }[]; topics: { slug: string; title: string }[]; explanationMd: string;
    };
    expect(c.pairs.length).toBeGreaterThan(2);
    expect(c.pairs[0]).toHaveProperty("a");
    expect(c.topics.map((t) => t.slug)).toEqual(expect.arrayContaining(["modal-verbs", "conditionals"]));
  });

  it("404s on unknown and 400s on malformed slugs", async () => {
    expect((await call("/api/comparisons/ghost")).status).toBe(404);
    expect((await call("/api/comparisons/Bad_Slug")).status).toBe(400);
  });
});

describe("global body limit", () => {
  it("keeps POST /api/readings exempt (a >64 KB (multibyte) body is accepted)", async () => {
    const res = await post("/api/readings", { title: "Big", topic: "Science", body: "Café olé. ".repeat(6_000) });
    expect(res.status).toBe(201);
  });

  it("rejects a 70 KB write body with 413 on routes without their own limit", async () => {
    const res = await post("/api/vocab", { term: "x".repeat(70 * 1024) });
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ message: "Request body too large" });
  });
});
