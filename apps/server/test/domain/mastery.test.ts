import { describe, expect, it } from "vitest";
import { deriveItemStatus, isPending } from "../../src/domain/mastery";
import { newCardState, type CardState } from "../../src/domain/srs";

const now = new Date("2026-03-01T10:00:00Z");
const review = (stability: number, over: Partial<CardState> = {}): CardState => ({
  ...newCardState(now),
  state: "review",
  reps: 3,
  stability,
  ...over,
});
const base = { lastRecallRating: null, recallWasSolid: false, previousStatus: "new", hasVerifiedUse: false } as const;

describe("deriveItemStatus", () => {
  it("no reps -> new", () => {
    expect(deriveItemStatus({ ...base, cards: {} })).toBe("new");
    expect(deriveItemStatus({ ...base, cards: { recognition: newCardState(now), recall: newCardState(now) } })).toBe("new");
  });
  it("recall in learning -> learning", () => {
    const recall = review(1, { state: "learning" });
    expect(deriveItemStatus({ ...base, cards: { recognition: review(30), recall } })).toBe("learning");
  });
  it("relearning -> learning", () => {
    expect(deriveItemStatus({ ...base, cards: { recall: review(1, { state: "relearning" }) } })).toBe("learning");
  });
  it("recognition+recall review, recall stability 10 -> consolidating", () => {
    expect(deriveItemStatus({ ...base, cards: { recognition: review(30), recall: review(10) } })).toBe("consolidating");
  });
  it("both >= 21 -> learned", () => {
    expect(deriveItemStatus({ ...base, cards: { recognition: review(21), recall: review(21) } })).toBe("learned");
  });
  it("recognition < 21 with recall >= 21 -> consolidating", () => {
    expect(deriveItemStatus({ ...base, cards: { recognition: review(5), recall: review(40) } })).toBe("consolidating");
  });
  const all = { recognition: review(25), recall: review(25), cloze: review(25), production: review(25) };
  it("all four >= 21 without verified use -> learned, not mastered", () => {
    expect(deriveItemStatus({ ...base, cards: all, hasVerifiedUse: false })).toBe("learned");
  });
  it("all four >= 21 with verified use -> mastered", () => {
    expect(deriveItemStatus({ ...base, cards: all, hasVerifiedUse: true })).toBe("mastered");
  });
  it("verified use but production < 21 -> learned", () => {
    expect(deriveItemStatus({ ...base, cards: { ...all, production: review(5) }, hasVerifiedUse: true })).toBe("learned");
  });
  it.each(["learned", "mastered"] as const)("previous %s + again -> forgotten", (previousStatus) => {
    expect(deriveItemStatus({ ...base, previousStatus, lastRecallRating: "again", cards: all })).toBe("forgotten");
  });
  it("again without prior learned/mastered is not forgotten", () => {
    expect(
      deriveItemStatus({ ...base, previousStatus: "consolidating", lastRecallRating: "again", cards: { recognition: review(30), recall: review(10) } }),
    ).toBe("consolidating");
  });
  it("stays forgotten while the last recall is still again (another card reviewed since)", () => {
    expect(
      deriveItemStatus({ ...base, previousStatus: "forgotten", lastRecallRating: "again", cards: { recognition: review(30), recall: review(1, { state: "relearning" }) } }),
    ).toBe("forgotten");
  });
  it("a recall lapse from a solid recall card is forgotten even if the status had dropped to learning", () => {
    expect(
      deriveItemStatus({ ...base, previousStatus: "learning", lastRecallRating: "again", recallWasSolid: true, cards: { recognition: review(1, { state: "relearning" }), recall: review(1, { state: "relearning" }) } }),
    ).toBe("forgotten");
  });
  it("a recall rated good after forgetting leaves forgotten", () => {
    expect(
      deriveItemStatus({ ...base, previousStatus: "forgotten", lastRecallRating: "good", cards: { recognition: review(30), recall: review(1, { state: "relearning" }) } }),
    ).toBe("learning");
  });
  it("forgotten wins over learning when relearning after lapse", () => {
    expect(
      deriveItemStatus({ ...base, previousStatus: "learned", lastRecallRating: "again", cards: { recall: review(1, { state: "relearning" }) } }),
    ).toBe("forgotten");
  });
  it("a single easy review of recognition and recall is never learned", () => {
    const first = (): CardState => ({ ...newCardState(now), state: "review", reps: 1, stability: 15 });
    const s = deriveItemStatus({ ...base, lastRecallRating: "easy", cards: { recognition: first(), recall: first() } });
    expect(s).not.toBe("learned");
    expect(s).not.toBe("mastered");
  });
  it("partial reviews (recognition reviewed, recall still new) -> learning, never progress", () => {
    expect(deriveItemStatus({ ...base, cards: { recognition: review(30), recall: newCardState(now) } })).toBe("learning");
    expect(deriveItemStatus({ ...base, cards: { recognition: review(30) } })).toBe("learning");
    expect(deriveItemStatus({ ...base, cards: { cloze: review(30) } })).toBe("learning");
  });
});

describe("isPending", () => {
  const dayEnd = new Date("2026-03-02T00:00:00Z");
  it("true when a non-new card is due before dayEnd", () => {
    expect(isPending([review(5, { due: new Date("2026-03-01T12:00:00Z") })], dayEnd)).toBe(true);
  });
  it("false when due at/after dayEnd", () => {
    expect(isPending([review(5, { due: dayEnd })], dayEnd)).toBe(false);
  });
  it("ignores new cards", () => {
    expect(isPending([{ ...newCardState(now), due: now }], dayEnd)).toBe(false);
  });
  it("false for empty", () => {
    expect(isPending([], dayEnd)).toBe(false);
  });
});
