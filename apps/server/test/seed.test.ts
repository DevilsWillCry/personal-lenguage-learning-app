import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { ERROR_TAGS } from "@lla/shared";
import { getDb } from "../src/db/client";
import { exerciseAttempts, exercises } from "../src/db/schema";
import { buildSeedSql, buildSeedStatements, type ContentFile } from "../src/seed/build";

// Workers pool has no node fs: fixtures come in as raw strings.
type Glob = (pattern: string, opts: { query: string; import: string; eager: true }) => Record<string, string>;
const raw = (import.meta as unknown as { glob: Glob }).glob("./fixtures/content/**/*", { query: "?raw", import: "default", eager: true });
const files: ContentFile[] = Object.entries(raw).map(([p, content]) => ({ path: p.replace("./fixtures/", ""), content }));
const GRAMMAR = "content/grammar/present-perfect-vs-past-simple.md";
const withFile = (path: string, edit: (s: string) => string): ContentFile[] =>
  files.map((f) => (f.path === path ? { ...f, content: edit(f.content) } : f));

async function run(): Promise<void> {
  for (const s of buildSeedStatements(files)) await env.DB.prepare(s).run();
}
const count = async (table: string) =>
  (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())!.n;

describe("buildSeedSql validation", () => {
  it("builds from valid fixtures", () => {
    expect(buildSeedSql(files)).toContain("INSERT INTO grammar_topics");
  });
  it("names the file when category is invalid", () => {
    expect(() => buildSeedSql(withFile(GRAMMAR, (s) => s.replace("category: Verb Tenses", "category: Nope")))).toThrow(GRAMMAR);
  });
  it("names the file when category is missing", () => {
    expect(() => buildSeedSql(withFile(GRAMMAR, (s) => s.replace("category: Verb Tenses\n", "")))).toThrow(GRAMMAR);
  });
  it("rejects unknown error tags", () => {
    expect(() => buildSeedSql(withFile(GRAMMAR, (s) => s.replace("grammar.verb_tenses.present_perfect_vs_past", "grammar.nope")))).toThrow(/errorTag/);
  });
  it("rejects a slug that differs from the file name", () => {
    expect(() => buildSeedSql(withFile(GRAMMAR, (s) => s.replace("slug: present-perfect-vs-past-simple", "slug: other")))).toThrow(GRAMMAR);
  });
  it("rejects a comparison pointing at a missing topic", () => {
    const p = "content/comparisons/since-vs-for.json";
    expect(() => buildSeedSql(withFile(p, (s) => s.replace("present-perfect-vs-past-simple", "ghost")))).toThrow(p);
  });
  it("rejects malformed frontmatter", () => {
    expect(() => buildSeedSql(withFile(GRAMMAR, () => "no frontmatter"))).toThrow(GRAMMAR);
  });
  it("only uses known error tags in fixtures", () => {
    const tags = [...buildSeedSql(files).matchAll(/"errorTag":"([^"]+)"/g)].map((m) => m[1]!);
    expect(tags.length).toBeGreaterThan(0);
    for (const t of tags) expect(Object.hasOwn(ERROR_TAGS, t)).toBe(true);
  });
});

describe("seed on D1", () => {
  it("is idempotent and stores apostrophes intact", async () => {
    await run();
    const before = { t: await count("grammar_topics"), e: await count("exercises"), r: await count("readings"), x: await count("grammar_examples"), m: await count("common_mistakes"), c: await count("comparisons") };
    await run();
    expect(before.t).toBeGreaterThan(0);
    expect({ t: await count("grammar_topics"), e: await count("exercises"), r: await count("readings"), x: await count("grammar_examples"), m: await count("common_mistakes"), c: await count("comparisons") }).toEqual(before);
    const ex = await env.DB.prepare("SELECT sentence_en FROM grammar_examples").first<{ sentence_en: string }>();
    expect(ex!.sentence_en).toBe("I've lived here since 2020.");
    const rd = await env.DB.prepare("SELECT word_count, difficulty, source_kind FROM readings WHERE id = 'reading:why-tests-matter'").first<{ word_count: number; difficulty: number; source_kind: string }>();
    expect(rd!.word_count).toBe(20);
    expect(rd!.difficulty).toBeGreaterThan(0);
  });

  it("maps reading questions and open question to exercises", async () => {
    await run();
    const rows = (await env.DB.prepare("SELECT id, type FROM exercises WHERE target_type='reading' ORDER BY id").all<{ id: string; type: string }>()).results;
    expect(rows.map((r) => r.type).sort()).toEqual(["comprehension_q", "comprehension_q", "open_q"]);
  });

  it("updates changed content and keeps existing attempts", async () => {
    await run();
    const db = getDb(env);
    const [ex] = await db.select().from(exercises).limit(1);
    await db.insert(exerciseAttempts).values({ exerciseId: ex!.id, response: "x" });
    const edited = withFile(GRAMMAR, (s) => s.replace("title: Present perfect vs past simple", "title: PP vs PS"));
    for (const s of buildSeedStatements(edited)) await env.DB.prepare(s).run();
    const t = await env.DB.prepare("SELECT title FROM grammar_topics WHERE slug='present-perfect-vs-past-simple'").first<{ title: string }>();
    expect(t!.title).toBe("PP vs PS");
    expect(await count("exercise_attempts")).toBe(1);
  });
});
