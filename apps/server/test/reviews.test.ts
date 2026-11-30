import { env, SELF } from "cloudflare:test";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ReviewPrompt } from "@lla/shared";
import { cardStateToRow } from "../src/db/cards";
import { getDb } from "../src/db/client";
import {
  activityLog, examples, exercises, grammarTopics, lexicalItems, profile, reviewIdempotency, reviewLogs, senses, srsCards,
} from "../src/db/schema";
import { newCardState } from "../src/domain/srs";
import { isUniqueViolation } from "../src/reviews/apply";
import { loadQueue } from "../src/reviews/queue";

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
  for (const t of [
    "review_idempotency", "review_logs", "activity_log", "error_events", "srs_cards", "exercises", "grammar_topics",
    "examples", "senses", "lexical_items", "profile",
  ]) {
    await env.DB.prepare(`DELETE FROM ${t}`).run();
  }
});

function call(path: string, init: RequestInit = {}) {
  return SELF.fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Cookie: cookie, ...(init.headers ?? {}) },
  });
}
const count = async (sql: string, ...binds: unknown[]) =>
  (await env.DB.prepare(sql).bind(...binds).first<{ n: number }>())!.n;

async function addItem(id: string, term: string, now = new Date()) {
  const db = getDb(env);
  await db.insert(lexicalItems).values({ id, term, lemma: term });
  await db.insert(senses).values({ itemId: id, definitionEn: `meaning of ${term}`, translationEs: `es-${term}` });
  await db.insert(examples).values({ itemId: id, sentenceEn: `I can ${term} today.` });
  const state = cardStateToRow(newCardState(now));
  await db.insert(srsCards).values([
    { id: `${id}-rec`, itemId: id, cardType: "recognition", ...state },
    { id: `${id}-recall`, itemId: id, cardType: "recall", ...state },
  ]);
}

const review = (cardId: string, body: Record<string, unknown>) =>
  call(`/api/reviews/${cardId}`, { method: "POST", body: JSON.stringify({ responseMs: 1500, ...body }) });

describe("review queue", () => {
  it("uses the user's local day for due cards and the new-card count", async () => {
    const db = getDb(env);
    await db.insert(profile).values({ timezone: "Europe/Madrid", newCardsPerDay: 2 });
    const now = new Date("2026-03-01T23:40:00Z"); // 00:40 on 2 March in Madrid
    const reviewState = { ...cardStateToRow(newCardState(now)), state: 2, stability: 5, reps: 3 };
    await db.insert(lexicalItems).values([
      { id: "x", term: "x", lemma: "x" }, { id: "y", term: "y", lemma: "y" }, { id: "z", term: "z", lemma: "z" },
    ]);
    await db.insert(srsCards).values([
      { id: "x-recall", itemId: "x", cardType: "recall", ...reviewState, due: new Date("2026-03-01T23:30:00Z") },
      // 23:30 local on 2 March: still today in Madrid.
      { id: "y-recall", itemId: "y", cardType: "recall", ...reviewState, due: new Date("2026-03-02T22:30:00Z") },
      // 00:30 local on 3 March: tomorrow.
      { id: "z-recall", itemId: "z", cardType: "recall", ...reviewState, due: new Date("2026-03-02T23:30:00Z") },
    ]);
    for (const id of ["n1", "n2", "n3"]) await addItem(id, id, now);
    await db.insert(activityLog).values([
      // 00:10 local on 2 March -> counts for today.
      { module: "reviews", activityType: "review_new", createdAt: new Date("2026-03-01T23:10:00Z") },
      // 23:50 local on 1 March -> yesterday.
      { module: "reviews", activityType: "review_new", createdAt: new Date("2026-03-01T22:50:00Z") },
    ]);

    const q = await loadQueue(db, now, 50);
    const ids = q.map((p) => p.cardId);
    expect(ids.slice(0, 2)).toEqual(["x-recall", "y-recall"]);
    expect(ids).not.toContain("z-recall");
    expect(q.filter((p) => p.cardId.startsWith("n"))).toHaveLength(1);
  });

  it("GET returns prompts; production cards carry no accepted answers", async () => {
    await addItem("w", "help");
    await getDb(env).insert(srsCards).values({ id: "w-prod", itemId: "w", cardType: "production", ...cardStateToRow(newCardState(new Date())) });
    const res = await call("/api/reviews/queue?limit=50");
    expect(res.status).toBe(200);
    const q = (await res.json()) as ReviewPrompt[];
    const recall = q.find((p) => p.cardId === "w-recall")!;
    expect(recall.cardType).toBe("recall");
    expect(recall.accepted).toContain("help");
    const prod = q.find((p) => p.cardId === "w-prod")!;
    expect(prod.accepted).toBeUndefined();
    expect(prod.prompt).toMatchObject({ kind: "production", term: "help" });
    expect((await call("/api/reviews/queue?limit=0")).status).toBe(400);
  });
});

describe("POST /api/reviews/:cardId", () => {
  it("is idempotent: the same key twice logs and reschedules once", async () => {
    await addItem("i", "run");
    const body = { rating: "good", responseText: "run", idempotencyKey: "key-123456" };
    const first = await review("i-recall", body);
    expect(first.status).toBe(200);
    const a = (await first.json()) as { nextDue: string; itemStatus?: string };
    const second = await review("i-recall", body);
    expect(second.status).toBe(200);
    const b = (await second.json()) as { nextDue: string };
    expect(b.nextDue).toBe(a.nextDue);
    expect(a.itemStatus).toBe("learning");
    expect(await count("SELECT COUNT(*) n FROM review_logs")).toBe(1);
    expect(await count("SELECT reps n FROM srs_cards WHERE id = 'i-recall'")).toBe(1);
    expect(await count("SELECT COUNT(*) n FROM activity_log WHERE activity_type = 'review_new'")).toBe(1);
  });

  it("concurrent requests with the same key apply the review once", async () => {
    await addItem("i", "run");
    const body = { rating: "good", responseText: "run", idempotencyKey: "race-key-1" };
    const res = await Promise.all([review("i-recall", body), review("i-recall", body), review("i-recall", body)]);
    expect(res.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(await count("SELECT COUNT(*) n FROM review_logs")).toBe(1);
    expect(await count("SELECT reps n FROM srs_cards WHERE id = 'i-recall'")).toBe(1);
    expect((await review("i-rec", body)).status).toBe(409);
  });

  it("a duplicate key aborts the whole batch with a detectable UNIQUE error", async () => {
    await addItem("i", "run");
    const db = getDb(env);
    await db.insert(reviewIdempotency).values({ key: "dup-key-1", cardId: "i-recall" });
    const err = await db.batch([
      db.insert(reviewIdempotency).values({ key: "dup-key-1", cardId: "i-recall" }),
      db.insert(reviewLogs).values({ cardId: "i-recall", rating: "good", reviewedAt: new Date() }),
    ]).catch((e: unknown) => e);
    expect(isUniqueViolation(err)).toBe(true);
    expect(await count("SELECT COUNT(*) n FROM review_logs")).toBe(0);
  });

  it("unlocks cloze and production when recall reaches stability >= 3", async () => {
    await addItem("i", "run");
    const past = new Date(Date.now() - 10 * 86_400_000);
    await getDb(env).update(srsCards).set({
      state: 2, stability: 8, difficulty: 5, reps: 3, scheduledDays: 8, lastReview: new Date(past.getTime() - 8 * 86_400_000), due: past,
    }).where(eq(srsCards.id, "i-recall"));
    const res = await review("i-recall", { rating: "good", responseText: "run", idempotencyKey: "unlock-key-1" });
    expect(res.status).toBe(200);
    expect(await count("SELECT stability >= 3 n FROM srs_cards WHERE id = 'i-recall'")).toBe(1);
    const types = await env.DB.prepare("SELECT card_type FROM srs_cards WHERE item_id = 'i' ORDER BY card_type").all();
    expect(types.results.map((r) => r.card_type)).toEqual(["cloze", "production", "recall", "recognition"]);
  });

  it("records vocab.recall_failure when a recall review is rated again", async () => {
    await addItem("i", "run");
    const res = await review("i-recall", { rating: "again", responseText: "walk", idempotencyKey: "again-key-1" });
    expect(res.status).toBe(200);
    expect(await count("SELECT COUNT(*) n FROM error_events WHERE error_tag = 'vocab.recall_failure' AND target_id = 'i'")).toBe(1);
    expect(await count("SELECT was_correct n FROM review_logs")).toBe(0);
  });

  it("validates input and rejects unknown cards", async () => {
    expect((await review("nope", { rating: "good", idempotencyKey: "valid-key-1" })).status).toBe(404);
    await addItem("i", "run");
    expect((await review("i-recall", { rating: "great", idempotencyKey: "valid-key-2" })).status).toBe(400);
    expect((await review("i-recall", { rating: "good" })).status).toBe(400);
  });
});

describe("grammar cards", () => {
  async function addTopic() {
    const db = getDb(env);
    await db.insert(grammarTopics).values({ id: "t1", slug: "would-and-could", category: "Modal Verbs", cefr: "B1", title: "Would and could" });
    await db.insert(exercises).values([
      { id: "e1", type: "cloze", targetType: "topic", targetId: "t1", prompt: { text: "I ___ help you if I could." }, answer: { accepted: ["would"], errorTag: "grammar.modal_verbs.would_vs_could" } },
      { id: "e2", type: "transform", targetType: "topic", targetId: "t1", prompt: { text: "Can you help me? (more polite)" }, answer: { accepted: ["could you help me"], errorTag: "grammar.modal_verbs.would_vs_could" } },
      { id: "e3", type: "open_q", targetType: "topic", targetId: "t1", prompt: { text: "Explain." }, answer: { accepted: [] } },
    ]);
    await db.insert(srsCards).values({ id: "g1", grammarTopicId: "t1", cardType: "grammar_cloze", ...cardStateToRow(newCardState(new Date())) });
  }

  it("picks a different auto-gradable exercise on consecutive queues", async () => {
    await addTopic();
    const pick = async () => {
      const q = (await (await call("/api/reviews/queue")).json()) as ReviewPrompt[];
      const g = q.find((p) => p.cardId === "g1")!;
      expect(g.cardType).toBe("grammar_cloze");
      return g.exerciseId;
    };
    const first = await pick();
    const second = await pick();
    const third = await pick();
    expect(["e1", "e2"]).toContain(first);
    expect(second).not.toBe(first);
    expect(third).not.toBe(second);
  });

  it("records the exercise errorTag when a grammar review fails", async () => {
    await addTopic();
    const q = (await (await call("/api/reviews/queue")).json()) as ReviewPrompt[];
    expect(q.find((p) => p.cardId === "g1")!.accepted?.length).toBe(1);
    const res = await review("g1", { rating: "again", responseText: "should", idempotencyKey: "grammar-key-1" });
    expect(res.status).toBe(200);
    expect((await res.json()) as object).not.toHaveProperty("itemStatus");
    expect(await count("SELECT COUNT(*) n FROM error_events WHERE error_tag = 'grammar.modal_verbs.would_vs_could'")).toBe(1);
  });
});
