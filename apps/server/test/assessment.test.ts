import { env, SELF } from "cloudflare:test";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AssessmentBlock, AssessmentResults, ProfileResponse } from "@lla/shared";
import { buildSeedStatements, type ContentFile } from "../src/seed/build";

// Workers pool has no node fs: the real bank comes in as raw strings.
type Glob = (pattern: string, opts: { query: string; import: string; eager: true }) => Record<string, string>;
const raw = (import.meta as unknown as { glob: Glob }).glob("../../../content/assessment/*.json", { query: "?raw", import: "default", eager: true });
const bankFiles: ContentFile[] = Object.entries(raw).map(([p, content]) => ({ path: p.replace(/^(\.\.\/)+/, ""), content }));
const topTxt = Object.values((import.meta as unknown as { glob: Glob }).glob("../../../content/frequency/top.txt", { query: "?raw", import: "default", eager: true }))[0]!;

const BASE = "https://example.com";
let cookie = "";

beforeAll(async () => {
  const res = await SELF.fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: "correct horse" }),
  });
  cookie = (res.headers.get("set-cookie") ?? "").split(";")[0]!;
});

beforeEach(async () => {
  for (const t of ["assessment_answers", "assessments", "assessment_items", "error_events", "skill_estimate_history", "skill_estimates", "profile"]) {
    await env.DB.prepare(`DELETE FROM ${t}`).run();
  }
  for (const s of buildSeedStatements(bankFiles)) await env.DB.prepare(s).run();
});

function call(path: string, init: RequestInit = {}) {
  return SELF.fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Cookie: cookie, ...(init.headers ?? {}) },
  });
}
const post = (path: string, body?: unknown) => call(path, { method: "POST", ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
const count = async (sql: string, ...binds: unknown[]) =>
  (await env.DB.prepare(sql).bind(...binds).first<{ n: number }>())!.n;

type ItemRow = { id: string; kind: string; data: string };
async function itemData(id: string): Promise<Record<string, unknown>> {
  const row = await env.DB.prepare("SELECT data FROM assessment_items WHERE id = ?").bind(id).first<ItemRow>();
  return JSON.parse(row!.data) as Record<string, unknown>;
}

type Strategy = { grammarCorrect: (level: string, index: number) => boolean };

/** Answers every block; correct answers come from the bank rows (the API never sends them). */
async function runToEnd(id: string, s: Strategy): Promise<string[]> {
  const steps: string[] = [];
  for (let guard = 0; guard < 20; guard++) {
    const res = await call(`/api/assessments/${id}/next`);
    expect(res.status).toBe(200);
    const block = (await res.json()) as AssessmentBlock;
    steps.push(block.step === "grammar" || block.step === "reading" ? `${block.step}:${block.level}` : block.step);
    if (block.step === "done") return steps;
    const answers: { itemId: string; response: boolean | string }[] = [];
    if (block.step === "vocab_yesno") {
      for (const it of block.items) answers.push({ itemId: it.id, response: (await itemData(it.id)).real === true });
    } else if (block.step === "vocab_recall") {
      for (const it of block.items) answers.push({ itemId: it.id, response: ((await itemData(it.id)).accepted as string[])[0]! });
    } else if (block.step === "grammar") {
      for (const [i, it] of block.items.entries()) {
        const right = ((await itemData(it.id)).accepted as string[])[0]!;
        answers.push({ itemId: it.id, response: s.grammarCorrect(block.level, i) ? right : "zzz wrong" });
      }
    } else {
      for (const q of block.questions) answers.push({ itemId: q.id, response: ((await itemData(q.id)).accepted as string[])[0]! });
    }
    const a = await post(`/api/assessments/${id}/answers`, { answers });
    expect(a.status).toBe(200);
  }
  throw new Error("assessment did not finish");
}

async function start(): Promise<string> {
  const res = await post("/api/assessments");
  expect(res.status).toBe(201);
  return ((await res.json()) as { id: string }).id;
}

describe("GET /api/profile", () => {
  it("creates the default profile and 7 declared skill estimates once", async () => {
    const res = await call("/api/profile");
    expect(res.status).toBe(200);
    const body = (await res.json()) as ProfileResponse;
    expect(body.profile.declaredLevel).toBe("B1");
    expect(body.skills).toHaveLength(7);
    for (const s of body.skills) expect(s).toMatchObject({ cefr: "B1", confidence: "none", source: "declared" });
    await call("/api/profile");
    expect(await count("SELECT COUNT(*) AS n FROM profile")).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM skill_estimates")).toBe(7);
  });

  it("requires a session", async () => {
    expect((await SELF.fetch(`${BASE}/api/profile`)).status).toBe(401);
  });
});

describe("assessment flow", () => {
  it("full run sets vocabulary, grammar and reading from the assessment and leaves the other skills alone", async () => {
    await call("/api/profile");
    const id = await start();
    const steps = await runToEnd(id, { grammarCorrect: () => true });
    expect(steps).toEqual([
      "vocab_yesno", "vocab_recall", "grammar:A2", "grammar:B1", "grammar:B2", "grammar:C1",
      "reading:B1", "reading:B2", "reading:C1", "done",
    ]);

    const fin = await post(`/api/assessments/${id}/finish`);
    expect(fin.status).toBe(200);
    const results = (await fin.json()) as AssessmentResults;
    expect(results.vocabulary.cefr).toBe("C2");
    expect(results.grammar.cefr).toBe("C1");
    expect(results.reading.cefr).toBe("C1");

    const rows = await env.DB.prepare("SELECT skill, cefr, confidence, source FROM skill_estimates").all<Record<string, string>>();
    const bySkill = Object.fromEntries(rows.results.map((r) => [r.skill, r]));
    expect(bySkill.reading).toMatchObject({ cefr: "C1", confidence: "medium", source: "assessment" });
    expect(bySkill.grammar).toMatchObject({ source: "assessment", confidence: "medium" });
    expect(bySkill.vocabulary).toMatchObject({ source: "assessment", confidence: "medium" });
    for (const s of ["listening", "speaking", "writing", "pronunciation"]) {
      expect(bySkill[s]).toMatchObject({ cefr: "B1", confidence: "none", source: "declared" });
    }
    expect(await count("SELECT COUNT(*) AS n FROM skill_estimate_history WHERE source = 'assessment'")).toBe(3);
    expect(await count("SELECT COUNT(*) AS n FROM error_events")).toBe(0);
    const a = await env.DB.prepare("SELECT finished_at, results FROM assessments WHERE id = ?").bind(id).first<{ finished_at: number; results: string }>();
    expect(a!.finished_at).toBeGreaterThan(0);
    expect(JSON.parse(a!.results)).toEqual(results);

    const get = await call(`/api/assessments/${id}`);
    expect(((await get.json()) as { results: AssessmentResults }).results).toEqual(results);
  });

  it("stops grammar early and logs grammar misses as assessment errors", async () => {
    const id = await start();
    // A2 1/6 -> stop straight to reading.
    const steps = await runToEnd(id, { grammarCorrect: (level, i) => level === "A2" && i === 0 });
    expect(steps.filter((s) => s.startsWith("grammar"))).toEqual(["grammar:A2"]);
    const fin = await post(`/api/assessments/${id}/finish`);
    expect(fin.status).toBe(200);
    const results = (await fin.json()) as AssessmentResults;
    expect(results.grammar).toMatchObject({ cefr: "A1", stopAfter: "A2" });
    const errs = await env.DB.prepare("SELECT skill, error_tag, source_type, source_id FROM error_events").all<Record<string, string>>();
    expect(errs.results).toHaveLength(5);
    for (const e of errs.results) {
      expect(e).toMatchObject({ skill: "grammar", source_type: "assessment", source_id: id });
      expect(e.error_tag).toMatch(/^grammar\.|^preposition\./);
    }
    // Finish without a profile still creates the 4 untouched declared skills.
    expect(await count("SELECT COUNT(*) AS n FROM skill_estimates WHERE source = 'declared'")).toBe(4);
  });

  it("finishing twice returns the same results without writing again", async () => {
    const id = await start();
    await runToEnd(id, { grammarCorrect: () => false });
    const first = await (await post(`/api/assessments/${id}/finish`)).json();
    const again = await post(`/api/assessments/${id}/finish`);
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual(first);
    expect(await count("SELECT COUNT(*) AS n FROM skill_estimate_history")).toBe(3);
  });

  it("never sends answers or real/pseudo flags to the client, in payloads or item ids", async () => {
    const id = await start();
    const seen = new Set<string>();
    for (let guard = 0; guard < 20; guard++) {
      const text = await (await call(`/api/assessments/${id}/next`)).text();
      expect(text).not.toMatch(/accepted|"real"|pseudo|errorTag/);
      const block = JSON.parse(text) as AssessmentBlock;
      if (block.step === "done") break;
      seen.add(block.step);
      const items: { id: string }[] = block.step === "reading" ? block.questions : block.items;
      const answers: { itemId: string; response: boolean | string }[] = [];
      for (const it of items) {
        const data = await itemData(it.id);
        const accepted = (data.accepted as string[] | undefined) ?? [];
        // Reading options necessarily contain the answer, and grammar choice hints such as "(since / for)" list it
        // among the alternatives on purpose; everything else must not contain it, and no id may.
        const payload = block.step === "reading" ? "" : JSON.stringify(it).replace(/\([^()]*\/[^()]*\)/g, "");
        for (const a of accepted) {
          const word = new RegExp(`(^|[^a-z])${a.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z])`);
          const leaks = word.test(payload.toLowerCase()) || it.id.toLowerCase().includes(a.toLowerCase());
          expect({ id: it.id, answer: a, leaks }).toEqual({ id: it.id, answer: a, leaks: false });
        }
        answers.push({ itemId: it.id, response: typeof data.real === "boolean" ? data.real : accepted[0]! });
      }
      expect((await post(`/api/assessments/${id}/answers`, { answers })).status).toBe(200);
    }
    expect([...seen]).toEqual(["vocab_yesno", "vocab_recall", "grammar", "reading"]);
  });
});

describe("assessment grading", () => {
  async function grammarId(promptFragment: string): Promise<string> {
    const row = await env.DB.prepare("SELECT id FROM assessment_items WHERE kind = 'grammar' AND data LIKE ?")
      .bind(`%${promptFragment}%`).first<{ id: string }>();
    return row!.id;
  }
  async function graded(response: string, promptFragment: string): Promise<boolean> {
    const id = await start();
    const itemId = await grammarId(promptFragment);
    expect((await post(`/api/assessments/${id}/answers`, { answers: [{ itemId, response }] })).status).toBe(200);
    const row = await env.DB.prepare("SELECT correct FROM assessment_answers WHERE assessment_id = ? AND item_id = ?")
      .bind(id, itemId).first<{ correct: number }>();
    return row!.correct === 1;
  }

  it("grammar needs the exact form: no typo tolerance on inflections", async () => {
    expect(await graded("had finishes", "(finish)")).toBe(false);
    expect(await graded("to have escapes", "(escape)")).toBe(false);
    expect(await graded("to have escaped", "(escape)")).toBe(true);
  });

  it("accepts contracted auxiliaries typed after the subject", async () => {
    expect(await graded("'ve lived", "(live) in Valencia")).toBe(true);
    expect(await graded("’ve been living", "(live) in Valencia")).toBe(true);
    expect(await graded("'d known", "(know) about the problem")).toBe(true);
    expect(await graded("'d stop", "(stop) interrupting")).toBe(true);
  });

  it("accepts the past simple in reported speech", async () => {
    expect(await graded("finished", "(finish)")).toBe(true);
  });

  it("keeps typo tolerance for vocabulary recall", async () => {
    const id = await start();
    const row = await env.DB.prepare("SELECT id FROM assessment_items WHERE kind = 'recall' AND data LIKE '%\"birthday\"%'").first<{ id: string }>();
    await post(`/api/assessments/${id}/answers`, { answers: [{ itemId: row!.id, response: "birthdy" }] });
    const ans = await env.DB.prepare("SELECT correct FROM assessment_answers WHERE assessment_id = ?").bind(id).first<{ correct: number }>();
    expect(ans!.correct).toBe(1);
  });
});

describe("assessment validation", () => {
  it("refuses to finish before every step is answered", async () => {
    const id = await start();
    expect((await post(`/api/assessments/${id}/finish`)).status).toBe(409);
  });

  it("rejects malformed answers and unknown items", async () => {
    const id = await start();
    expect((await post(`/api/assessments/${id}/answers`, { answers: [] })).status).toBe(400);
    expect((await post(`/api/assessments/${id}/answers`, { answers: [{ itemId: "nope", response: true }] })).status).toBe(400);
    const block = (await (await call(`/api/assessments/${id}/next`)).json()) as AssessmentBlock & { step: "vocab_yesno" };
    // A yes/no item needs a boolean.
    expect((await post(`/api/assessments/${id}/answers`, { answers: [{ itemId: block.items[0]!.id, response: "yes" }] })).status).toBe(400);
  });

  it("404s on an unknown assessment and 409s answers after finishing", async () => {
    expect((await call("/api/assessments/nope/next")).status).toBe(404);
    const id = await start();
    await runToEnd(id, { grammarCorrect: () => true });
    await post(`/api/assessments/${id}/finish`);
    const block = await call(`/api/assessments/${id}/next`);
    expect(((await block.json()) as AssessmentBlock).step).toBe("done");
    const items = await env.DB.prepare("SELECT id FROM assessment_items WHERE kind = 'grammar' LIMIT 1").first<{ id: string }>();
    expect((await post(`/api/assessments/${id}/answers`, { answers: [{ itemId: items!.id, response: "x" }] })).status).toBe(409);
  });
});

describe("assessment bank seed", () => {
  const VOCAB = "content/assessment/vocab.json";
  const GRAMMAR = "content/assessment/grammar.json";
  const edit = (path: string, f: (j: Record<string, unknown>) => void): ContentFile[] =>
    bankFiles.map((x) => {
      if (x.path !== path) return x;
      const j = JSON.parse(x.content) as Record<string, unknown>;
      f(j);
      return { ...x, content: JSON.stringify(j) };
    });

  it("is idempotent and drops items removed from the files", async () => {
    const n = await count("SELECT COUNT(*) AS n FROM assessment_items");
    expect(n).toBe(5 * 16 + 5 * 4 + 24 + 3 + 15);
    for (const s of buildSeedStatements(bankFiles)) await env.DB.prepare(s).run();
    expect(await count("SELECT COUNT(*) AS n FROM assessment_items")).toBe(n);
    const fewer = edit(VOCAB, (j) => {
      (j.bands as { recall: unknown[] }[])[0]!.recall.pop();
    });
    for (const s of buildSeedStatements(fewer)) await env.DB.prepare(s).run();
    expect(await count("SELECT COUNT(*) AS n FROM assessment_items WHERE id = 'vocab:recall:1000:3'")).toBe(0);
    expect(await count("SELECT COUNT(*) AS n FROM assessment_items")).toBe(n - 1);
  });

  it("rejects a level without 6 grammar items, naming the file", () => {
    expect(() => buildSeedStatements(edit(GRAMMAR, (j) => (j.items as unknown[]).pop()))).toThrow(GRAMMAR);
  });

  it("rejects unknown error tags and bands without 12 real words", () => {
    expect(() => buildSeedStatements(edit(GRAMMAR, (j) => {
      (j.items as { errorTag: string }[])[0]!.errorTag = "grammar.nope";
    }))).toThrow(/errorTag/);
    expect(() => buildSeedStatements(edit(VOCAB, (j) => {
      (j.bands as { real: string[] }[])[0]!.real.pop();
    }))).toThrow(VOCAB);
  });

  it("uses real words from each frequency band and pseudo-words outside the frequency list", () => {
    const rank = new Map<string, number>();
    let i = 0;
    for (const line of topTxt.split(/\r?\n/)) {
      const w = line.trim();
      if (!w || w.startsWith("#")) continue;
      i++;
      if (!rank.has(w)) rank.set(w, i);
    }
    const vocab = JSON.parse(bankFiles.find((f) => f.path === VOCAB)!.content) as {
      bands: { size: number; real: string[]; pseudo: string[]; recall: { accepted: string[] }[] }[];
    };
    let lo = 0;
    for (const b of vocab.bands) {
      for (const w of [...b.real, ...b.recall.map((r) => r.accepted[0]!)]) {
        const r = rank.get(w);
        expect({ w, inBand: r !== undefined && r > lo && r <= b.size }).toEqual({ w, inBand: true });
      }
      for (const p of b.pseudo) expect({ p, listed: rank.has(p) }).toEqual({ p, listed: false });
      lo = b.size;
    }
  });
});
