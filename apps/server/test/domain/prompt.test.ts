import { describe, expect, it } from "vitest";
import { buildPrompt, isReconstructable } from "../../src/reviews/prompt";

describe("reconstruction prompt", () => {
  it("needs at least 3 words", () => {
    expect(isReconstructable("Run fast.")).toBe(false);
    expect(isReconstructable("I run fast.")).toBe(true);
  });

  it("builds from an example with at least 3 words", () => {
    const item = {
      term: "run", ipa: null, pos: null, senses: [],
      examples: [{ sentenceEn: "Run!", translationEs: null }, { sentenceEn: "We run every day.", translationEs: "Corremos." }],
    };
    for (const r of [0, 0.5, 0.99]) {
      expect(buildPrompt("reconstruction", item, () => r)?.accepted).toEqual(["We run every day."]);
    }
  });
});
