import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it } from "vitest";
import { cardRowToState, cardStateToRow } from "../src/db/cards";
import { getDb } from "../src/db/client";
import { lexicalItems, srsCards } from "../src/db/schema";
import { newCardState } from "../src/domain/srs";
import { recordError } from "../src/errors/record";
import { refreshItemStatus } from "../src/vocab/status";
import { eq } from "drizzle-orm";

const now = new Date("2026-12-01T10:00:00Z");

beforeEach(async () => {
  for (const t of ["review_logs", "srs_cards", "lexical_items", "error_events"]) await env.DB.prepare(`DELETE FROM ${t}`).run();
});

describe("card row mapping", () => {
  it("round-trips every CardState field including learningSteps", () => {
    const s = { ...newCardState(now), learningSteps: 1, reps: 3, lapses: 1, state: "relearning" as const, stability: 2.5, lastReview: now };
    expect(cardRowToState(cardStateToRow(s) as never)).toEqual(s);
  });
});

describe("refreshItemStatus", () => {
  it("derives and persists status from cards", async () => {
    const db = getDb(env);
    await db.insert(lexicalItems).values({ id: "i1", term: "run", lemma: "run" });
    const base = cardStateToRow(newCardState(now));
    await db.insert(srsCards).values([
      { itemId: "i1", cardType: "recognition", ...base },
      { itemId: "i1", cardType: "recall", ...base },
    ]);
    expect(await refreshItemStatus(db, "i1", now)).toBe("new");

    await db.update(srsCards).set({ state: 1, reps: 1 }).where(eq(srsCards.cardType, "recall"));
    expect(await refreshItemStatus(db, "i1", now)).toBe("learning");
    const [row] = await db.select().from(lexicalItems).where(eq(lexicalItems.id, "i1"));
    expect(row!.status).toBe("learning");
  });
});

describe("recordError", () => {
  it("inserts an error event", async () => {
    await recordError(getDb(env), { skill: "vocabulary", errorTag: "vocab.recall_failure", sourceType: "review", sourceId: "c1", snippet: "run" });
    const r = await env.DB.prepare("SELECT error_tag, snippet FROM error_events").first();
    expect(r).toEqual({ error_tag: "vocab.recall_failure", snippet: "run" });
  });
});
