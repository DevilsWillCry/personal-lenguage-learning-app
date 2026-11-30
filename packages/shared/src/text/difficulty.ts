import { lemmaKey } from "./lemmatize";
import { tokenize } from "./tokenize";

/**
 * Reading difficulty 0-100: round(100 * (0.7 * pctOutside3k + 0.3 * min(avgSentenceLen / 30, 1))).
 * `rank` maps lemma -> 1-based frequency rank; lemmas ranked > 3000 or absent count as outside.
 */
export function difficultyOf(text: string, rank: Map<string, number>): number {
  const words = tokenize(text).filter((t) => t.isWord);
  if (words.length === 0) return 0;
  const outside = words.filter((w) => {
    const r = rank.get(lemmaKey(w.text));
    return r === undefined || r > 3000;
  }).length;
  const sentences = new Set(words.map((w) => w.sentenceIndex)).size;
  const avgLen = words.length / sentences;
  return Math.round(100 * (0.7 * (outside / words.length) + 0.3 * Math.min(avgLen / 30, 1)));
}
