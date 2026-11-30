import { describe, expect, it } from "vitest";
import { CONTRACTIONS, gradeTypedAnswer, normalizeAnswer } from "../src/grading";

describe("normalizeAnswer", () => {
  it("lowercases, strips punctuation, expands contractions", () => {
    expect(normalizeAnswer("  Don’t!! ")).toBe("do not");
    expect(normalizeAnswer("I‘m   here.")).toBe("i am here");
  });
  it("has a sizeable contraction table", () => {
    expect(Object.keys(CONTRACTIONS).length).toBeGreaterThanOrEqual(35);
    expect(CONTRACTIONS["don't"]).toBe("do not");
    expect(CONTRACTIONS["i'm"]).toBe("i am");
  });
});

describe("gradeTypedAnswer", () => {
  it("exact match is good", () => {
    expect(gradeTypedAnswer(["environment"], "Environment!")).toEqual({ correct: true, suggested: "good" });
  });
  it("treats contraction and expansion as equal", () => {
    expect(gradeTypedAnswer(["don't"], "do not").correct).toBe(true);
  });
  it("expands modal + 've contractions", () => {
    for (const m of ["would", "could", "should", "might", "must"]) {
      expect(normalizeAnswer(`${m}'ve done`)).toBe(`${m} have done`);
      expect(gradeTypedAnswer([`${m} have done`], `${m}'ve done`).correct).toBe(true);
      expect(gradeTypedAnswer([`${m}'ve done`], `${m} have done`).correct).toBe(true);
    }
    expect(gradeTypedAnswer(["we would have detected"], "we'd have detected").correct).toBe(true);
    expect(gradeTypedAnswer(["we would have detected"], "we wouldve detected").correct).toBe(true);
  });
  it("does not accept 'would of' for 'would have'", () => {
    expect(gradeTypedAnswer(["would have detected"], "would of detected").correct).toBe(false);
    expect(gradeTypedAnswer(["should have written"], "should of written").correct).toBe(false);
  });
  it("accepts contractions typed without the apostrophe", () => {
    expect(gradeTypedAnswer(["don't"], "dont")).toEqual({ correct: true, suggested: "good" });
    expect(gradeTypedAnswer(["I'm here"], "im here").correct).toBe(true);
  });
  it("keeps real words that look like apostrophe-less contractions", () => {
    expect(normalizeAnswer("its were well")).toBe("its were well");
    expect(normalizeAnswer("constructor")).toBe("constructor");
    expect(gradeTypedAnswer(["it's"], "its").correct).toBe(false);
  });
  it("tolerates one edit in words longer than 6 letters, suggests hard", () => {
    expect(gradeTypedAnswer(["environment"], "enviroment")).toEqual({ correct: true, suggested: "hard" });
  });
  it("does not tolerate typos in short words", () => {
    expect(gradeTypedAnswer(["would"], "wold")).toEqual({ correct: false, suggested: "again" });
  });
  it("does not tolerate two edits", () => {
    expect(gradeTypedAnswer(["environment"], "enviroment!x").correct).toBe(false);
    expect(gradeTypedAnswer(["environment"], "envirnmnt").correct).toBe(false);
  });
  it("requires same word count: 'set up' vs 'setup' is wrong", () => {
    expect(gradeTypedAnswer(["set up"], "setup").correct).toBe(false);
  });
  it("accepts any of several accepted answers", () => {
    expect(gradeTypedAnswer(["color", "colour"], "colour").suggested).toBe("good");
  });
  it("empty answer is wrong", () => {
    expect(gradeTypedAnswer(["a"], "  ").correct).toBe(false);
  });
});
