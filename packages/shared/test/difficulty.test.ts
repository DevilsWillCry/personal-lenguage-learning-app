import { describe, expect, it } from "vitest";
import { difficultyOf, lemmaKey } from "../src/text/index";

const top100 = ["the", "be", "to", "of", "and", "a", "in", "have", "it", "for", "not", "on", "with", "he", "as", "you", "do", "at"];
const rank = new Map(top100.map((w, i) => [lemmaKey(w), i + 1]));

describe("difficultyOf", () => {
  it("is low for top-100 words in short sentences", () => {
    expect(difficultyOf("You have it. He is in. It is on a to do.", rank)).toBeLessThan(15);
  });
  it("is high for rare words in long sentences", () => {
    const long = Array(35).fill("zymurgy").join(" ") + ".";
    expect(difficultyOf(long, rank)).toBe(100);
  });
  it("treats rank > 3000 as outside and empty text as 0", () => {
    expect(difficultyOf("", rank)).toBe(0);
    expect(difficultyOf("cat", new Map([["cat", 3001]]))).toBe(Math.round(100 * (0.7 + 0.3 / 30)));
  });
});
