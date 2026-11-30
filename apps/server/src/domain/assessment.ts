import type { CefrLevel } from "@lla/shared";

/** Placement scoring constants (spec 7.4). Tune here; tests pin the behaviour. */
export const ASSESSMENT_THRESHOLDS = {
  vocab: {
    /** Frequency bands; each one stands for the rank segment (previous band, band]. */
    bands: [1000, 2000, 3000, 5000, 8000] as const,
    realPerBand: 12,
    pseudoPerBand: 4,
    /** Words beyond 8k are not tested: the 8k band's known rate is extended over this many ranks. */
    tailWidth: 2000,
    /** Upper size bound (exclusive, except the C1 bound which includes 8000) per level. */
    cefrCuts: [
      { below: 2000, cefr: "A2" },
      { below: 3500, cefr: "B1" },
      { below: 5500, cefr: "B2" },
      { below: 8001, cefr: "C1" },
    ] as const satisfies readonly { below: number; cefr: CefrLevel }[],
    /** Share of the in-band score that comes from recall accuracy (the rest is the position in the band). */
    recallWeight: 0.3,
  },
  grammar: {
    levels: ["A2", "B1", "B2", "C1"] as const satisfies readonly CefrLevel[],
    itemsPerLevel: 6,
    /** A level is passed with at least this many correct. */
    passMin: 4,
    /** The test stops after a level with at most this many correct. */
    stopMax: 2,
  },
  reading: {
    levels: ["B1", "B2", "C1"] as const satisfies readonly CefrLevel[],
    passRatio: 0.7,
    fallback: "A2" as CefrLevel,
  },
};

const T = ASSESSMENT_THRESHOLDS;
const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);
const clamp = (n: number) => Math.min(100, Math.max(0, n));

export type VocabBandAnswers = {
  band: number;
  real: Record<string, boolean>;
  pseudo: Record<string, boolean>;
  recallCorrect: number;
  /** Recall items answered in this band; recall is ignored when 0 or absent. */
  recallTotal?: number;
};

export function vocabSizeToCefr(size: number): CefrLevel {
  for (const c of T.vocab.cefrCuts) if (size < c.below) return c.cefr;
  return "C2";
}

/** Size range [lo, hi) that a level covers, for the in-band score. */
function vocabBandRange(cefr: CefrLevel): [number, number] {
  const cuts = T.vocab.cefrCuts;
  const i = cuts.findIndex((c) => c.cefr === cefr);
  if (i === -1) {
    // C2: from the top band to the end of the tail segment.
    const top = T.vocab.bands[T.vocab.bands.length - 1]!;
    return [top, top + T.vocab.tailWidth];
  }
  return [i === 0 ? 0 : cuts[i - 1]!.below, cuts[i]!.below];
}

/**
 * Yes/no size test with pseudo-word correction (spec 7.4).
 * - Global false-alarm rate = pseudo-words answered "yes" / pseudo-words shown, over all bands.
 * - Per band: known = max(0, (hits - faRate * real) / real).
 * - Interpolation: each band's known rate is applied to the rank segment it stands for
 *   ((previous band, band], e.g. the 5k band covers ranks 3001-5000), and the 8k rate is extended
 *   over `tailWidth` ranks beyond 8000. estimatedSize = sum(known * segment width), so knowing every
 *   word up to 3k and nothing above gives 3000.
 * - Recall only moves `score` inside the level, never the level or the size.
 */
export function scoreVocab(answers: VocabBandAnswers[]): { estimatedSize: number; cefr: CefrLevel; score: number } {
  const pseudo = answers.flatMap((a) => Object.values(a.pseudo));
  const faRate = pseudo.length > 0 ? pseudo.filter(Boolean).length / pseudo.length : 0;
  const knownByBand = new Map<number, number>();
  for (const a of answers) {
    const real = Object.values(a.real);
    if (real.length === 0) continue;
    const hits = real.filter(Boolean).length;
    knownByBand.set(a.band, Math.max(0, (hits - faRate * real.length) / real.length));
  }

  let size = 0;
  let prev = 0;
  for (const band of T.vocab.bands) {
    size += (knownByBand.get(band) ?? 0) * (band - prev);
    prev = band;
  }
  size += (knownByBand.get(prev) ?? 0) * T.vocab.tailWidth;
  const estimatedSize = Math.round(size);

  const cefr = vocabSizeToCefr(estimatedSize);
  const [lo, hi] = vocabBandRange(cefr);
  const position = clamp(((estimatedSize - lo) / (hi - lo)) * 100);
  const recallTotal = answers.reduce((n, a) => n + (a.recallTotal ?? 0), 0);
  const recallCorrect = answers.reduce((n, a) => n + (a.recallTotal ? a.recallCorrect : 0), 0);
  const w = recallTotal > 0 ? T.vocab.recallWeight : 0;
  const score = Math.round(clamp((1 - w) * position + w * pct(recallCorrect, recallTotal)));
  return { estimatedSize, cefr, score };
}

type GrammarAnswer = { cefr: CefrLevel; correct: boolean };

function tally(answers: GrammarAnswer[]): Map<CefrLevel, { answered: number; correct: number }> {
  const m = new Map<CefrLevel, { answered: number; correct: number }>();
  for (const a of answers) {
    const t = m.get(a.cefr) ?? { answered: 0, correct: 0 };
    t.answered++;
    if (a.correct) t.correct++;
    m.set(a.cefr, t);
  }
  return m;
}

/**
 * Levels in ascending order; the level is the highest answered one with >= passMin correct.
 * Levels with no answers are skipped; the walk stops at a level with <= stopMax correct.
 * score = % correct on the level after the result (0 if never reached). Failing every level gives A1
 * scored on A2; passing C1 (no level above in the bank) scores C1 itself.
 */
export function scoreGrammar(answers: GrammarAnswer[]): { cefr: CefrLevel; score: number; stopAfter?: CefrLevel } {
  const t = tally(answers);
  let cefr: CefrLevel = "A1";
  let stopAfter: CefrLevel | undefined;
  const reached: CefrLevel[] = [];
  for (const level of T.grammar.levels) {
    const r = t.get(level);
    if (!r) continue;
    reached.push(level);
    if (r.correct >= T.grammar.passMin) cefr = level;
    if (r.correct <= T.grammar.stopMax) {
      stopAfter = level;
      break;
    }
  }
  const levels: readonly CefrLevel[] = T.grammar.levels;
  const top = levels[levels.length - 1]!;
  const next = cefr === "A1" ? levels[0]! : cefr === top ? top : levels[levels.indexOf(cefr) + 1]!;
  const n = reached.includes(next) ? t.get(next)! : undefined;
  const score = n ? pct(n.correct, n.answered) : 0;
  return { cefr, score, ...(stopAfter ? { stopAfter } : {}) };
}

/** Next grammar level to present, or 'stop' after a level with <= stopMax correct or after the last level. */
export function nextGrammarLevel(answersSoFar: GrammarAnswer[]): CefrLevel | "stop" {
  const t = tally(answersSoFar);
  for (const level of T.grammar.levels) {
    const r = t.get(level);
    if (!r || r.answered < T.grammar.itemsPerLevel) return level;
    if (r.correct <= T.grammar.stopMax) return "stop";
  }
  return "stop";
}

/** Highest text with >= 70% correct (A2 if none); score = % correct on the next text up (or the top text itself). */
export function scoreReading(results: { cefr: CefrLevel; correct: number; total: number }[]): { cefr: CefrLevel; score: number } {
  const levels: readonly CefrLevel[] = T.reading.levels;
  const sorted = [...results].sort((a, b) => levels.indexOf(a.cefr) - levels.indexOf(b.cefr));
  let cefr = T.reading.fallback;
  for (const r of sorted) if (r.total > 0 && r.correct / r.total >= T.reading.passRatio) cefr = r.cefr;
  const i = levels.indexOf(cefr);
  const nextLevel = i === -1 ? levels[0]! : levels[Math.min(i + 1, levels.length - 1)]!;
  const next = sorted.find((r) => r.cefr === nextLevel);
  return { cefr, score: next ? pct(next.correct, next.total) : 0 };
}
