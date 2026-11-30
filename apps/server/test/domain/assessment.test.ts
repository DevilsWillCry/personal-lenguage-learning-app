import { describe, expect, it } from "vitest";
import type { CefrLevel } from "@lla/shared";
import {
  ASSESSMENT_THRESHOLDS, nextGrammarLevel, scoreGrammar, scoreReading, scoreVocab, vocabSizeToCefr,
} from "../../src/domain/assessment";

const words = (prefix: string, n: number, known: boolean) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [`${prefix}${i}`, known]));

/** Real words known in bands up to `knownUpTo`, unknown above; pseudo-words all answered `pseudoYes`. */
function vocabAnswers(knownUpTo: number, pseudoYes: boolean, recallCorrect = 0) {
  return ASSESSMENT_THRESHOLDS.vocab.bands.map((band) => ({
    band,
    real: words(`r${band}-`, 12, band <= knownUpTo),
    pseudo: words(`p${band}-`, 4, pseudoYes),
    recallCorrect,
    recallTotal: 4,
  }));
}

const grammar = (cefr: CefrLevel, correct: number, total = 6) =>
  Array.from({ length: total }, (_, i) => ({ cefr, correct: i < correct }));

describe("scoreVocab", () => {
  it("all real known and no false alarms in 1k-3k, nothing above -> about 3000, B1", () => {
    const r = scoreVocab(vocabAnswers(3000, false));
    expect(Math.abs(r.estimatedSize - 3000)).toBeLessThanOrEqual(250);
    expect(r.cefr).toBe("B1");
  });

  it("penalizes saying yes to pseudo-words", () => {
    const r = scoreVocab(vocabAnswers(3000, true));
    expect(r.estimatedSize).toBeLessThan(1500);
  });

  it("only false alarms in the known bands still penalize", () => {
    const answers = vocabAnswers(3000, false).map((a) => (a.band <= 3000 ? { ...a, pseudo: words(`p${a.band}-`, 4, true) } : a));
    expect(scoreVocab(answers).estimatedSize).toBeLessThan(1500);
  });

  it("knowing every band reaches C2 through the tail segment", () => {
    const r = scoreVocab(vocabAnswers(8000, false));
    expect(r.estimatedSize).toBeGreaterThan(8000);
    expect(r.cefr).toBe("C2");
  });

  it("nothing known -> 0 and A2", () => {
    expect(scoreVocab(vocabAnswers(0, false))).toMatchObject({ estimatedSize: 0, cefr: "A2" });
  });

  it("recall moves the score within the band but never the band", () => {
    const low = scoreVocab(vocabAnswers(3000, false, 0));
    const high = scoreVocab(vocabAnswers(3000, false, 4));
    expect(high.score).toBeGreaterThan(low.score);
    expect(high.cefr).toBe(low.cefr);
    expect(high.estimatedSize).toBe(low.estimatedSize);
    expect(high.score).toBeLessThanOrEqual(100);
    expect(low.score).toBeGreaterThanOrEqual(0);
  });
});

describe("vocabSizeToCefr", () => {
  it("maps the spec boundaries", () => {
    expect(vocabSizeToCefr(1999)).toBe("A2");
    expect(vocabSizeToCefr(2000)).toBe("B1");
    expect(vocabSizeToCefr(3499)).toBe("B1");
    expect(vocabSizeToCefr(3500)).toBe("B2");
    expect(vocabSizeToCefr(5500)).toBe("C1");
    expect(vocabSizeToCefr(8000)).toBe("C1");
    expect(vocabSizeToCefr(8001)).toBe("C2");
  });
});

describe("scoreGrammar", () => {
  it("B1 6/6, B2 4/6, C1 2/6 -> B2 with score of C1 (33)", () => {
    const r = scoreGrammar([...grammar("B1", 6), ...grammar("B2", 4), ...grammar("C1", 2)]);
    expect(r.cefr).toBe("B2");
    expect(r.score).toBeCloseTo(33, 0);
    expect(r.stopAfter).toBe("C1");
  });

  it("score is 0 when the next level was not reached", () => {
    const r = scoreGrammar([...grammar("A2", 6), ...grammar("B1", 2)]);
    expect(r).toMatchObject({ cefr: "A2", score: 33, stopAfter: "B1" });
    expect(scoreGrammar([...grammar("A2", 6)]).score).toBe(0);
  });

  it("failing A2 -> A1, scored on A2", () => {
    expect(scoreGrammar(grammar("A2", 1))).toMatchObject({ cefr: "A1", score: 17, stopAfter: "A2" });
  });

  it("ignores levels after the stop", () => {
    const r = scoreGrammar([...grammar("A2", 2), ...grammar("B1", 6)]);
    expect(r.cefr).toBe("A1");
  });
});

describe("nextGrammarLevel", () => {
  it("starts at A2", () => {
    expect(nextGrammarLevel([])).toBe("A2");
  });
  it("stops after A2 1/6", () => {
    expect(nextGrammarLevel(grammar("A2", 1))).toBe("stop");
  });
  it("continues on 3/6 and on a pass", () => {
    expect(nextGrammarLevel(grammar("A2", 3))).toBe("B1");
    expect(nextGrammarLevel([...grammar("A2", 6), ...grammar("B1", 5)])).toBe("B2");
  });
  it("stays on a partially answered level", () => {
    expect(nextGrammarLevel(grammar("A2", 1, 3))).toBe("A2");
  });
  it("stops after C1", () => {
    expect(nextGrammarLevel([...grammar("A2", 6), ...grammar("B1", 6), ...grammar("B2", 6), ...grammar("C1", 6)])).toBe("stop");
  });
});

describe("scoreReading", () => {
  it("B1 4/5, B2 3/5, C1 1/4 -> B1", () => {
    const r = scoreReading([
      { cefr: "B1", correct: 4, total: 5 }, { cefr: "B2", correct: 3, total: 5 }, { cefr: "C1", correct: 1, total: 4 },
    ]);
    expect(r.cefr).toBe("B1");
    expect(r.score).toBe(60);
  });
  it("none reaching 70% -> A2", () => {
    const r = scoreReading([
      { cefr: "B1", correct: 3, total: 5 }, { cefr: "B2", correct: 1, total: 5 }, { cefr: "C1", correct: 0, total: 4 },
    ]);
    expect(r.cefr).toBe("A2");
  });
  it("exactly 70% passes", () => {
    expect(scoreReading([{ cefr: "B1", correct: 7, total: 10 }]).cefr).toBe("B1");
  });
});
