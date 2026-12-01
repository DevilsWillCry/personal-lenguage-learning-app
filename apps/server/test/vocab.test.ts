import { env, SELF } from "cloudflare:test";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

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
  for (const t of ["review_logs", "srs_cards", "examples", "item_relations", "senses", "common_mistakes", "lexical_items"]) {
    await env.DB.prepare(`DELETE FROM ${t}`).run();
  }
});
afterEach(() => vi.restoreAllMocks());

function call(path: string, init: RequestInit = {}) {
  return SELF.fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Cookie: cookie, ...(init.headers ?? {}) },
  });
}
const json = (body: unknown) => ({ body: JSON.stringify(body) });
const count = async (sql: string) => (await env.DB.prepare(sql).first<{ n: number }>())!.n;

const WOULD = {
  term: "would", kind: "word", pos: "modal verb", ipa: "/wʊd/", cefr: "A2",
  senses: [
    { definitionEn: "used to talk about a hypothetical situation", translationEs: "haría", usageContext: "hypothesis", register: "neutral" },
    { definitionEn: "used to make a polite request", translationEs: "¿podrías?", usageContext: "politeness", register: "formal" },
  ],
  examples: [{ sentenceEn: "Would you help me?", translationEs: "¿Me ayudarías?", contextLabel: "polite request" }],
  relations: [{ relation: "variation", term: "wouldn't" }, { relation: "variation", term: "would like" }],
  mistakes: [{ wrong: "I would to go", right: "I would go", explanation: "no 'to' after modal" }],
};

describe("vocab API", () => {
  it("requires a session", async () => {
    const res = await SELF.fetch(`${BASE}/api/vocab`);
    expect(res.status).toBe(401);
  });

  it("POST creates item with recognition and recall cards", async () => {
    const res = await call("/api/vocab", { method: "POST", ...json(WOULD) });
    expect(res.status).toBe(201);
    const item = (await res.json()) as { id: string; status: string; senses: unknown[]; examples: unknown[]; relations: unknown[]; mistakes: unknown[] };
    expect(item.status).toBe("new");
    expect(item.senses).toHaveLength(2);
    expect(item.examples).toHaveLength(1);
    expect(item.relations).toHaveLength(2);
    expect(item.mistakes).toHaveLength(1);
    const cards = await env.DB.prepare("SELECT card_type, state, learning_steps FROM srs_cards WHERE item_id = ? ORDER BY card_type").bind(item.id).all();
    expect(cards.results.map((r) => r.card_type)).toEqual(["recall", "recognition"]);
    expect(cards.results.every((r) => r.state === 0)).toBe(true);
  });

  it("POST rejects invalid input and duplicates", async () => {
    expect((await call("/api/vocab", { method: "POST", ...json({ term: "" }) })).status).toBe(400);
    expect((await call("/api/vocab", { method: "POST", ...json(WOULD) })).status).toBe(201);
    expect((await call("/api/vocab", { method: "POST", ...json(WOULD) })).status).toBe(409);
  });

  it("PUT changes translation_es and persists", async () => {
    const created = (await (await call("/api/vocab", { method: "POST", ...json(WOULD) })).json()) as { id: string; senses: { id: string }[] };
    const body = { ...WOULD, senses: [{ definitionEn: "hyp", translationEs: "cambiado", register: "neutral" }] };
    const put = await call(`/api/vocab/${created.id}`, { method: "PUT", ...json(body) });
    expect(put.status).toBe(200);
    const got = (await (await call(`/api/vocab/${created.id}`)).json()) as { senses: { translationEs: string }[] };
    expect(got.senses).toHaveLength(1);
    expect(got.senses[0]!.translationEs).toBe("cambiado");
    expect(await count("SELECT COUNT(*) n FROM srs_cards")).toBe(2);
  });

  it("DELETE removes item and cascades", async () => {
    const created = (await (await call("/api/vocab", { method: "POST", ...json(WOULD) })).json()) as { id: string };
    expect((await call(`/api/vocab/${created.id}`, { method: "DELETE" })).status).toBe(204);
    expect((await call(`/api/vocab/${created.id}`)).status).toBe(404);
    expect(await count("SELECT COUNT(*) n FROM srs_cards")).toBe(0);
    expect(await count("SELECT COUNT(*) n FROM senses")).toBe(0);
  });

  it("save-from-context dedups by lemma, adding examples only", async () => {
    mockDictionary(404);
    const first = await call("/api/vocab/save-from-context", {
      method: "POST",
      ...json({ term: "deployed", sentence: "We deployed the app.", sourceType: "reading", sourceId: "r1", sourceOffset: 3 }),
    });
    expect(first.status).toBe(201);
    const a = (await first.json()) as { item: { id: string; lemma: string }; created: boolean };
    expect(a.created).toBe(true);
    expect(a.item.lemma).toBe("deploy");

    const second = await call("/api/vocab/save-from-context", {
      method: "POST",
      ...json({ term: "deploying", sentence: "She is deploying it now.", sourceType: "reading", sourceId: "r2" }),
    });
    expect(second.status).toBe(200);
    const b = (await second.json()) as { item: { id: string }; created: boolean };
    expect(b.created).toBe(false);
    expect(b.item.id).toBe(a.item.id);

    expect(await count("SELECT COUNT(*) n FROM lexical_items")).toBe(1);
    expect(await count("SELECT COUNT(*) n FROM examples WHERE origin = 'saved_context'")).toBe(2);
    expect(await count("SELECT COUNT(*) n FROM srs_cards")).toBe(2);
  });

  it("save-from-context dedups use/uses and by-lemma finds it", async () => {
    mockDictionary(404);
    const post = (term: string) => call("/api/vocab/save-from-context", { method: "POST", ...json({ term, sentence: `I ${term} it.`, sourceType: "manual" }) });
    await post("use");
    expect(((await (await post("uses")).json()) as { created: boolean }).created).toBe(false);
    expect(await count("SELECT COUNT(*) n FROM lexical_items")).toBe(1);
    expect((await call("/api/vocab/by-lemma/uses")).status).toBe(200);
    expect((await call("/api/vocab/by-lemma/nope")).status).toBe(404);
  });

  it("save-from-context does not duplicate an identical example", async () => {
    mockDictionary(404);
    const body = { term: "deploy", sentence: "We deploy daily.", sourceType: "reading", sourceId: "r1" };
    await call("/api/vocab/save-from-context", { method: "POST", ...json(body) });
    await call("/api/vocab/save-from-context", { method: "POST", ...json(body) });
    expect(await count("SELECT COUNT(*) n FROM examples")).toBe(1);
  });

  it("save-from-context uses dictionary data and origin when found", async () => {
    mockDictionary(200);
    const res = await call("/api/vocab/save-from-context", {
      method: "POST",
      ...json({ term: "deploy", sentence: "We deploy daily.", sourceType: "manual" }),
    });
    const { item } = (await res.json()) as { item: { origin: string; ipa: string; term: string } };
    expect(item.origin).toBe("dictionary");
    expect(item.ipa).toBe("/dɪˈplɔɪ/");
    expect(item.term).toBe("deploy");
  });

  it("stats reflect statuses", async () => {
    const a = (await (await call("/api/vocab", { method: "POST", ...json(WOULD) })).json()) as { id: string };
    await call("/api/vocab", { method: "POST", ...json({ term: "run" }) });
    await env.DB.prepare("UPDATE lexical_items SET status = 'learned' WHERE id = ?").bind(a.id).run();
    const stats = (await (await call("/api/vocab/stats")).json()) as Record<string, number>;
    expect(stats).toMatchObject({ new: 1, learned: 1, learning: 0, consolidating: 0, mastered: 0, forgotten: 0, pending: 0 });
  });

  it("list filters by status, q and pending", async () => {
    const a = (await (await call("/api/vocab", { method: "POST", ...json(WOULD) })).json()) as { id: string };
    await call("/api/vocab", { method: "POST", ...json({ term: "run" }) });
    await env.DB.prepare("UPDATE lexical_items SET status = 'learned' WHERE id = ?").bind(a.id).run();
    const byStatus = (await (await call("/api/vocab?status=learned")).json()) as { term: string }[];
    expect(byStatus.map((i) => i.term)).toEqual(["would"]);
    const byQ = (await (await call("/api/vocab?q=ru")).json()) as { term: string }[];
    expect(byQ.map((i) => i.term)).toEqual(["run"]);
    expect(((await (await call("/api/vocab?pending=1")).json()) as unknown[]).length).toBe(0);
    // make recall card of "would" review state and overdue
    await env.DB.prepare("UPDATE srs_cards SET state = 2, due = ? WHERE item_id = ? AND card_type = 'recall'").bind(Date.now() - 1000, a.id).run();
    const pending = (await (await call("/api/vocab?pending=1")).json()) as { term: string }[];
    expect(pending.map((i) => i.term)).toEqual(["would"]);
    expect(((await (await call("/api/vocab/stats")).json()) as Record<string, number>).pending).toBe(1);
  });

  it("searches with long and special-character queries (no LIKE pattern limit)", async () => {
    await call("/api/vocab", { method: "POST", ...json({ term: "100% sure" }) });
    await call("/api/vocab", { method: "POST", ...json({ term: "run" }) });
    const search = async (q: string) => {
      const res = await call(`/api/vocab?q=${encodeURIComponent(q)}`);
      expect(res.status).toBe(200);
      return ((await res.json()) as { term: string }[]).map((i) => i.term);
    };
    expect(await search("ñ".repeat(200))).toEqual([]);
    expect(await search("_".repeat(60))).toEqual([]);
    expect(await search("0%")).toEqual(["100% sure"]);
    expect(await search("R_N")).toEqual([]);
    expect(await search("RU")).toEqual(["run"]);
  });

  it("stores many senses, examples, relations and mistakes in one save", async () => {
    const big = {
      term: "set",
      senses: Array.from({ length: 30 }, (_, i) => ({ definitionEn: `sense ${i}`, translationEs: `es ${i}`, usageContext: "ctx" })),
      examples: Array.from({ length: 50 }, (_, i) => ({ sentenceEn: `Set example ${i}.`, translationEs: `Ejemplo ${i}.`, contextLabel: "work" })),
      relations: Array.from({ length: 100 }, (_, i) => ({ relation: "related", term: `rel ${i}` })),
      mistakes: Array.from({ length: 30 }, (_, i) => ({ wrong: `w ${i}`, right: `r ${i}`, explanation: "x" })),
    };
    const res = await call("/api/vocab", { method: "POST", ...json(big) });
    expect(res.status).toBe(201);
    const item = (await res.json()) as { id: string; senses: unknown[]; examples: unknown[]; relations: unknown[]; mistakes: unknown[] };
    expect([item.senses.length, item.examples.length, item.relations.length, item.mistakes.length]).toEqual([30, 50, 100, 30]);
    const put = await call(`/api/vocab/${item.id}`, { method: "PUT", ...json({ ...big, term: "set" }) });
    expect(put.status).toBe(200);
    expect(await count("SELECT COUNT(*) n FROM item_relations")).toBe(100);
    expect(await count("SELECT COUNT(*) n FROM senses")).toBe(30);
  });

  it("rejects bad status filter", async () => {
    expect((await call("/api/vocab?status=bogus")).status).toBe(400);
  });
});

function mockDictionary(status: number) {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;
    if (!url.startsWith("https://api.dictionaryapi.dev/")) return new Response("unexpected", { status: 500 });
    if (status !== 200) return new Response("{}", { status });
    return new Response(JSON.stringify([{
      word: "deploy",
      phonetics: [{ text: "/dɪˈplɔɪ/", audio: "https://x/deploy.mp3" }],
      meanings: [{ partOfSpeech: "verb", definitions: [{ definition: "to put into use" }], synonyms: ["roll out"], antonyms: ["withdraw"] }],
    }]), { status: 200, headers: { "Content-Type": "application/json" } });
  });
  void 0;
}

describe("dictionary API", () => {
  it("404 for unknown word", async () => {
    mockDictionary(404);
    expect((await call("/api/dictionary/xyzzyq")).status).toBe(404);
  });

  it("maps dictionary response", async () => {
    mockDictionary(200);
    const res = await call("/api/dictionary/deploy");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ipa: "/dɪˈplɔɪ/", audioUrl: "https://x/deploy.mp3",
      senses: [{ pos: "verb", definitionEn: "to put into use" }],
      synonyms: ["roll out"], antonyms: ["withdraw"],
    });
  });
});
