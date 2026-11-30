import { describe, expect, it } from "vitest";
import { lemmaKey, lemmatize, sentenceAt, tokenize } from "../src/text/index";

describe("lemmatize", () => {
  it.each([
    ["running", "run"], ["studies", "study"], ["went", "go"], ["better", "good"],
    ["deployed", "deploy"], ["deploying", "deploy"], ["boxes", "box"], ["cats", "cat"],
    ["studied", "study"], ["stopped", "stop"], ["making", "make"], ["used", "use"],
    ["Gave", "give"], ["uses", "use"], ["causes", "cause"], ["sizes", "size"], ["cases", "case"],
    ["houses", "house"], ["responses", "response"], ["shoes", "shoe"], ["boxes", "box"], ["watches", "watch"],
    ["classes", "class"], ["buzzes", "buzz"], ["goes", "go"], ["caches", "cache"], ["closes", "close"], ["buses", "bus"], ["class", "class"], ["is", "be"], ["children", "child"],
  ])("%s -> %s", (w, l) => expect(lemmatize(w)).toBe(l));

  it("lemmaKey lemmatizes each word", () => {
    expect(lemmaKey("Gave Up")).toBe("give up");
    expect(lemmaKey("  Look   forward to ")).toBe("look forward to");
  });
});

describe("tokenize", () => {
  it("keeps contractions as one word token with offsets", () => {
    const text = "I don’t know.";
    const words = tokenize(text).filter((t) => t.isWord);
    expect(words.map((t) => t.text)).toEqual(["I", "don’t", "know"]);
    for (const t of words) expect(text.slice(t.start, t.end)).toBe(t.text);
  });
  it("tracks sentence index", () => {
    const words = tokenize("A b. C d e. F.").filter((t) => t.isWord);
    expect(words.map((t) => t.sentenceIndex)).toEqual([0, 0, 1, 1, 1, 2]);
  });
});

describe("sentenceAt", () => {
  it("returns the sentence containing the offset", () => {
    expect(sentenceAt("A b. C d e. F.", 6)).toBe("C d e.");
    expect(sentenceAt("A b. C d e. F.", 0)).toBe("A b.");
  });
});
