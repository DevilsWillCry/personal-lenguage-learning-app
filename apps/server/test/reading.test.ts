import { env, SELF } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { buildSeedStatements, topLemmas, type ContentFile } from "../src/seed/build";
import { TOP_LEMMAS } from "../src/reading/frequency.generated";
import topTxt from "../../../content/frequency/top.txt?raw";

const BASE = "https://example.com";
const READING = "reading:why-tests-matter";
let cookie = "";

type Glob = (pattern: string, opts: { query: string; import: string; eager: true }) => Record<string, string>;
const raw = (import.meta as unknown as { glob: Glob }).glob("./fixtures/content/**/*", { query: "?raw", import: "default", eager: true });
const files: ContentFile[] = Object.entries(raw).map(([p, content]) => ({ path: p.replace("./fixtures/", ""), content }));

beforeAll(async () => {
  for (const s of buildSeedStatements(files)) await env.DB.prepare(s).run();
  const res = await SELF.fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: "correct horse" }),
  });
  cookie = (res.headers.get("set-cookie") ?? "").split(";")[0]!;
});

beforeEach(async () => {
  for (const t of ["exercise_attempts", "error_events", "reading_progress", "examples", "srs_cards", "lexical_items", "skill_estimates", "activity_log"]) {
    await env.DB.prepare(`DELETE FROM ${t}`).run();
  }
  await env.DB.prepare("DELETE FROM readings WHERE source_kind = 'user'").run();
});

function call(path: string, init: RequestInit = {}) {
  return SELF.fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Cookie: cookie, ...(init.headers ?? {}) },
  });
}
const post = (path: string, body: unknown) => call(path, { method: "POST", body: JSON.stringify(body) });
const count = async (sql: string, ...args: unknown[]) => (await env.DB.prepare(sql).bind(...args).first<{ n: number }>())!.n;

/** A word saved from the fixture reading, as save-from-context would store it. */
async function saveFromReading(id: string, lemma: string, sentence: string) {
  await env.DB.prepare("INSERT INTO lexical_items (id, term, lemma, kind, origin, status, created_at) VALUES (?, ?, ?, 'word', 'manual', 'new', 0)")
    .bind(id, lemma, lemma).run();
  await env.DB.prepare("INSERT INTO examples (id, item_id, sentence_en, origin, source_type, source_id, created_at) VALUES (?, ?, ?, 'saved_context', 'reading', ?, 0)")
    .bind(`ex-${id}`, id, sentence, READING).run();
}

type Activities = {
  questions: { id: string; kind: string; text: string; options: string[] | null }[];
  openQuestion: { id: string; text: string } | null;
  summary: { id: string; text: string };
  clozes: { id: string; text: string }[];
};

describe("frequency module", () => {
  it("matches the top-3000 lemmas of content/frequency/top.txt", () => {
    expect(TOP_LEMMAS.split("\n")).toEqual(topLemmas(topTxt, 3000));
  });
});

describe("readings API", () => {
  it("requires a session", async () => {
    expect((await SELF.fetch(`${BASE}/api/readings`)).status).toBe(401);
  });

  it("rejects a text over 60,000 characters with 413", async () => {
    const res = await post("/api/readings", { title: "Long", topic: "Science", body: "a".repeat(60_001) });
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ message: "Text too long (max 60,000 characters)" });
  });

  it("rejects an oversized raw request body with 413 before parsing it", async () => {
    const res = await call("/api/readings", { method: "POST", body: "x".repeat(600_000) });
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ message: "Text too long (max 60,000 characters)" });
  });

  it("stores HTML as plain text", async () => {
    const res = await post("/api/readings", { title: "Html", topic: "Science", body: "<img src=x onerror=alert(1)>" });
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: string };
    const got = (await (await call(`/api/readings/${encodeURIComponent(id)}`)).json()) as { reading: { body: string } };
    expect(got.reading.body).toBe("<img src=x onerror=alert(1)>");
  });

  it("rejects a non-http source URL (it is rendered as a link)", async () => {
    const res = await post("/api/readings", { title: "X", topic: "Science", body: "Hi.", sourceUrl: "javascript:alert(1)" });
    expect(res.status).toBe(400);
  });

  it("lists a user text with sourceKind user and computed difficulty", async () => {
    const body = "The cat sat on the mat. Ephemeral serendipity obfuscates quintessential paradigms.";
    const res = await post("/api/readings", { title: "Mine", topic: "Science", cefr: "B2", body });
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: string };
    const list = (await (await call("/api/readings?sourceKind=user")).json()) as { id: string; sourceKind: string; difficulty: number; wordCount: number }[];
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id, sourceKind: "user", wordCount: 11 });
    expect(list[0]!.difficulty).toBeGreaterThan(0);
    // Filters exclude it when they do not match.
    expect(await (await call("/api/readings?sourceKind=user&cefr=A2")).json()).toEqual([]);
    expect(await (await call("/api/readings?sourceKind=user&length=long")).json()).toEqual([]);
    expect(await (await call("/api/readings?sourceKind=user&length=short")).json()).toHaveLength(1);
  });

  it("returns the reading with known lemmas present in the text, and saves progress", async () => {
    await saveFromReading("i-bug", "bug", "The team found a bug.");
    await env.DB.prepare("UPDATE lexical_items SET status = 'consolidating' WHERE id = 'i-bug'").run();
    await saveFromReading("i-zebra", "zebra", "A zebra.");
    const id = encodeURIComponent(READING);
    const got = (await (await call(`/api/readings/${id}`)).json()) as { reading: { id: string }; progress: { status: string }; knownLemmas: Record<string, string> };
    expect(got.reading.id).toBe(READING);
    expect(got.progress.status).toBe("unread");
    expect(got.knownLemmas).toEqual({ bug: "consolidating" });

    expect((await call(`/api/readings/${id}/progress`, { method: "PUT", body: JSON.stringify({ status: "done", position: 12 }) })).status).toBe(200);
    const again = (await (await call(`/api/readings/${id}`)).json()) as { progress: { status: string; position: number } };
    expect(again.progress).toMatchObject({ status: "done", position: 12 });
  });

  it("logs study time once when a reading becomes done, clamped to an hour", async () => {
    const id = encodeURIComponent(READING);
    const put = (body: unknown) => call(`/api/readings/${id}/progress`, { method: "PUT", body: JSON.stringify(body) });
    expect((await put({ status: "reading", position: 3, durationMs: 60_000 })).status).toBe(200);
    expect(await count("SELECT COUNT(*) n FROM activity_log")).toBe(0);
    expect((await put({ status: "done", position: 12, durationMs: 5 * 3_600_000 })).status).toBe(200);
    expect((await put({ status: "done", position: 12, durationMs: 60_000 })).status).toBe(200);
    const rows = await env.DB.prepare("SELECT module, activity_type t, ref_id r, duration_s d FROM activity_log").all();
    expect(rows.results).toEqual([{ module: "reading", t: "reading_done", r: READING, d: 3600 }]);
    expect((await put({ status: "done", position: 1, durationMs: -1 })).status).toBe(400);
  });

  it("logs no duration when the client sends none", async () => {
    await env.DB.prepare("DELETE FROM reading_progress").run();
    await call(`/api/readings/${encodeURIComponent(READING)}/progress`, { method: "PUT", body: JSON.stringify({ status: "done", position: 1 }) });
    expect(await count("SELECT duration_s n FROM activity_log WHERE activity_type = 'reading_done'")).toBe(0);
  });

  it("serves activities without answers", async () => {
    await saveFromReading("i-find", "find", "The team found a bug.");
    const res = await call(`/api/readings/${encodeURIComponent(READING)}/activities`);
    expect(res.status).toBe(200);
    const a = (await res.json()) as Activities;
    expect(a.questions.map((q) => q.kind)).toEqual(["comprehension_q", "main_idea"]);
    expect(a.openQuestion?.text).toBe("Do you write tests at work? Why or why not?");
    expect(a.clozes).toHaveLength(1);
    expect(a.clozes[0]!.text).toBe("The team ____ a bug.");
    expect(JSON.stringify(a)).not.toContain("accepted");
    expect(await count("SELECT COUNT(*) n FROM exercises WHERE origin = 'template' AND type = 'cloze' AND validated = 1")).toBe(1);
  });
});

describe("POST /api/exercises/:id/attempt", () => {
  it("a correct cloze records a verified use of the item", async () => {
    await saveFromReading("i-find", "find", "The team found a bug.");
    const a = (await (await call(`/api/readings/${encodeURIComponent(READING)}/activities`)).json()) as Activities;
    const res = await post(`/api/exercises/${encodeURIComponent(a.clozes[0]!.id)}/attempt`, { response: "Found" });
    expect(await res.json()).toMatchObject({ isCorrect: true });
    const row = await env.DB.prepare("SELECT verified_use_item_id v, is_correct c FROM exercise_attempts").first<{ v: string; c: number }>();
    expect(row).toEqual({ v: "i-find", c: 1 });
  });

  it("a correct cloze after an earlier attempt is not a verified use (the answer was revealed)", async () => {
    await saveFromReading("i-find", "find", "The team found a bug.");
    const a = (await (await call(`/api/readings/${encodeURIComponent(READING)}/activities`)).json()) as Activities;
    const id = encodeURIComponent(a.clozes[0]!.id);
    const wrong = (await (await post(`/api/exercises/${id}/attempt`, { response: "find" })).json()) as { correctAnswer: string };
    expect(wrong.correctAnswer).toBe("found");
    expect(await (await post(`/api/exercises/${id}/attempt`, { response: wrong.correctAnswer })).json()).toMatchObject({ isCorrect: true });
    expect(await count("SELECT COUNT(*) n FROM exercise_attempts WHERE verified_use_item_id IS NOT NULL")).toBe(0);
  });

  it("re-requesting activities keeps an existing cloze unchanged", async () => {
    await saveFromReading("i-find", "find", "The team found a bug.");
    await call(`/api/readings/${encodeURIComponent(READING)}/activities`);
    await env.DB.prepare("UPDATE exercises SET prompt = '{\"text\":\"kept\",\"kind\":\"cloze\"}' WHERE type = 'cloze'").run();
    const a = (await (await call(`/api/readings/${encodeURIComponent(READING)}/activities`)).json()) as Activities;
    expect(a.clozes[0]!.text).toBe("kept");
  });

  it("a wrong cloze does not record a verified use", async () => {
    await saveFromReading("i-find", "find", "The team found a bug.");
    const a = (await (await call(`/api/readings/${encodeURIComponent(READING)}/activities`)).json()) as Activities;
    const res = await post(`/api/exercises/${encodeURIComponent(a.clozes[0]!.id)}/attempt`, { response: "find" });
    expect(await res.json()).toMatchObject({ isCorrect: false });
    expect(await count("SELECT COUNT(*) n FROM exercise_attempts WHERE verified_use_item_id IS NOT NULL")).toBe(0);
  });

  it("a failed comprehension question records reading.comprehension and lowers the reading skill", async () => {
    await call("/api/profile");
    const before = await count("SELECT score n FROM skill_estimates WHERE skill = 'reading'");
    const res = await post(`/api/exercises/${encodeURIComponent(`exercise:${READING}:q1`)}/attempt`, { response: "A feature" });
    expect(await res.json()).toEqual({ isCorrect: false, explanation: "It's in the second sentence.", correctAnswer: "A bug" });
    expect(await count("SELECT COUNT(*) n FROM error_events WHERE error_tag = 'reading.comprehension' AND skill = 'reading'")).toBe(1);
    expect(await count("SELECT score n FROM skill_estimates WHERE skill = 'reading'")).toBeLessThan(before);
  });

  it("a correct choice records no error and raises the reading skill", async () => {
    const res = await post(`/api/exercises/${encodeURIComponent(`exercise:${READING}:q1`)}/attempt`, { response: "a bug" });
    expect(await res.json()).toMatchObject({ isCorrect: true });
    expect(await count("SELECT COUNT(*) n FROM error_events")).toBe(0);
    expect(await count("SELECT score n FROM skill_estimates WHERE skill = 'reading'")).toBeGreaterThan(50);
  });

  it("an exercise without a CEFR level does not move the skill score", async () => {
    await call("/api/profile");
    await env.DB.prepare("INSERT INTO exercises (id, type, target_type, target_id, cefr, prompt, answer, origin, validated, created_at) VALUES ('ex-nocefr', 'comprehension_q', 'reading', ?, NULL, '{\"text\":\"Q?\",\"options\":[\"a\",\"b\"]}', '{\"accepted\":[\"a\"]}', 'seed', 1, 0)")
      .bind(READING).run();
    expect(await (await post("/api/exercises/ex-nocefr/attempt", { response: "b" })).json()).toMatchObject({ isCorrect: false });
    expect(await count("SELECT score n FROM skill_estimates WHERE skill = 'reading'")).toBe(50);
    await env.DB.prepare("DELETE FROM exercises WHERE id = 'ex-nocefr'").run();
  });

  it("rejects an oversized attempt body with 413", async () => {
    const res = await call(`/api/exercises/${encodeURIComponent(`exercise:${READING}:q1`)}/attempt`, { method: "POST", body: "x".repeat(70_000) });
    expect(res.status).toBe(413);
  });

  it("an open answer is stored self-assessed with is_correct null", async () => {
    const res = await post(`/api/exercises/${encodeURIComponent(`exercise:${READING}:open`)}/attempt`, { response: "Yes, because...", selfRating: "good" });
    expect(await res.json()).toEqual({ isCorrect: null, explanation: null, correctAnswer: null });
    const row = await env.DB.prepare("SELECT is_correct c, self_rating r FROM exercise_attempts").first<{ c: number | null; r: string }>();
    expect(row).toEqual({ c: null, r: "good" });
  });

  it("logs the attempt as reading activity with its clamped duration and score", async () => {
    const q1 = `exercise:${READING}:q1`;
    await post(`/api/exercises/${encodeURIComponent(q1)}/attempt`, { response: "a bug", durationMs: 42_400 });
    await post(`/api/exercises/${encodeURIComponent(q1)}/attempt`, { response: "A feature", durationMs: 3_600_000 });
    await post(`/api/exercises/${encodeURIComponent(`exercise:${READING}:open`)}/attempt`, { response: "Yes", selfRating: "good" });
    const rows = await env.DB.prepare("SELECT module, activity_type t, ref_id r, duration_s d, score s FROM activity_log ORDER BY duration_s").all();
    expect(rows.results).toEqual([
      { module: "reading", t: "exercise", r: `exercise:${READING}:open`, d: 0, s: null },
      { module: "reading", t: "exercise", r: q1, d: 42, s: 1 },
      { module: "reading", t: "exercise", r: q1, d: 300, s: 0 },
    ]);
  });

  it("logs attempts at grammar topic exercises under the grammar module", async () => {
    await env.DB.prepare("INSERT OR REPLACE INTO exercises (id, type, target_type, target_id, cefr, prompt, answer, origin, validated, created_at) VALUES ('ex-topic', 'cloze', 'topic', 'topic:x', NULL, '{\"text\":\"I ___ go.\"}', '{\"accepted\":[\"will\"]}', 'seed', 1, 0)").run();
    await post("/api/exercises/ex-topic/attempt", { response: "will", durationMs: 5000 });
    expect(await env.DB.prepare("SELECT module, duration_s d, score s FROM activity_log").first()).toEqual({ module: "grammar", d: 5, s: 1 });
    await env.DB.prepare("DELETE FROM exercises WHERE id = 'ex-topic'").run();
  });

  it("404s on an unknown exercise and 400s on invalid input", async () => {
    expect((await post("/api/exercises/nope/attempt", { response: "x" })).status).toBe(404);
    expect((await post(`/api/exercises/${encodeURIComponent(`exercise:${READING}:q1`)}/attempt`, { response: 3 })).status).toBe(400);
  });
});

