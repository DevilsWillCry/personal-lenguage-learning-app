import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { getDb } from "../src/db/client";
import { grammarTopics, lexicalItems, srsCards } from "../src/db/schema";

async function seedParents() {
  const db = getDb(env);
  const [item] = await db
    .insert(lexicalItems)
    .values({ term: "would", lemma: `would-${crypto.randomUUID()}` })
    .returning();
  const [topic] = await db
    .insert(grammarTopics)
    .values({ slug: `t-${crypto.randomUUID()}`, category: "Modal Verbs", cefr: "B1", title: "t" })
    .returning();
  return { db, itemId: item!.id, topicId: topic!.id };
}

async function checkError(p: Promise<unknown>) {
  const e = (await p.then(() => null, (err: unknown) => err)) as { cause?: { message?: string } } | null;
  expect(e, "expected insert to fail").not.toBeNull();
  return e?.cause?.message ?? String(e);
}

const base = { cardType: "recognition" as const, due: new Date() };

describe("srs_cards CHECK constraint", () => {
  it("rejects both item_id and grammar_topic_id", async () => {
    const { db, itemId, topicId } = await seedParents();
    expect(await checkError(db.insert(srsCards).values({ ...base, itemId, grammarTopicId: topicId }))).toMatch(/CHECK/);
  });

  it("rejects neither", async () => {
    const db = getDb(env);
    expect(await checkError(db.insert(srsCards).values(base))).toMatch(/CHECK/);
  });

  it("accepts exactly one and enforces uniqueness per (item, card_type)", async () => {
    const { db, itemId, topicId } = await seedParents();
    await db.insert(srsCards).values({ ...base, itemId });
    await db.insert(srsCards).values({ ...base, grammarTopicId: topicId });
    await expect(db.insert(srsCards).values({ ...base, itemId })).rejects.toThrow();
  });
});

describe("exercise_attempts verified-use lookup", () => {
  it("uses the verified_use_item_id index", async () => {
    const plan = await env.DB.prepare(
      "EXPLAIN QUERY PLAN SELECT id FROM exercise_attempts WHERE verified_use_item_id = ?1 AND is_correct = 1 LIMIT 1",
    ).bind("i1").all<{ detail: string }>();
    expect(plan.results.map((r) => r.detail).join("\n")).toMatch(/USING INDEX exercise_attempts_verified_idx/);
  });
});
