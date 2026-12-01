import { describe, expect, it } from "vitest";
import { buildQueue, type QueueCard } from "../../src/reviews/queue";

const t0 = Date.parse("2026-03-01T10:00:00Z");
const card = (cardId: string, itemId: string, cardType: QueueCard["cardType"], minutes: number): QueueCard => ({
  cardId, itemId, cardType, due: new Date(t0 + minutes * 60_000),
});

function adjacentSameItem(q: QueueCard[]): number {
  let n = 0;
  for (let i = 1; i < q.length; i++) if (q[i]!.itemId === q[i - 1]!.itemId) n++;
  return n;
}

describe("buildQueue", () => {
  it("avoids adjacent cards of the same item when possible", () => {
    const due = [
      card("a1", "A", "recognition", 1),
      card("a2", "A", "recall", 2),
      card("a3", "A", "cloze", 3),
      card("b1", "B", "recognition", 4),
      card("b2", "B", "recall", 5),
    ];
    const q = buildQueue(due, [], 10, 0);
    expect(q).toHaveLength(5);
    expect(adjacentSameItem(q)).toBe(0);
    expect(q.map((c) => c.itemId).join("")).toBe("ABABA");
  });

  it("puts due cards first, in the priority order given", () => {
    const due = [card("c", "C", "recall", 30), card("a", "A", "recall", 10), card("b", "B", "recall", 20)];
    const fresh = [card("n1", "N", "recognition", 0)];
    const q = buildQueue(due, fresh, 10, 0);
    expect(q.map((c) => c.cardId)).toEqual(["c", "a", "b", "n1"]);
  });

  it("alternates card types when items allow it", () => {
    const due = [
      card("a1", "A", "recall", 1),
      card("b1", "B", "recall", 2),
      card("c1", "C", "recognition", 3),
    ];
    const q = buildQueue(due, [], 10, 0);
    expect(q.map((c) => c.cardId)).toEqual(["a1", "c1", "b1"]);
  });

  it("limits new cards to newLimit - newDoneToday", () => {
    const fresh = Array.from({ length: 6 }, (_, i) => card(`n${i}`, `I${i}`, "recognition", i));
    expect(buildQueue([], fresh, 10, 8)).toHaveLength(2);
    expect(buildQueue([], fresh, 10, 12)).toHaveLength(0);
  });

  it("keeps the remaining run when adjacency cannot be avoided", () => {
    const due = [card("a1", "A", "recall", 1), card("a2", "A", "recognition", 2)];
    expect(buildQueue(due, [], 10, 0).map((c) => c.cardId)).toEqual(["a1", "a2"]);
  });
});
