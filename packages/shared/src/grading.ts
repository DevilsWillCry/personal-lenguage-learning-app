import type { Rating } from "./enums";

/** Lowercase contraction -> expansion. Applied word by word after punctuation stripping. */
export const CONTRACTIONS: Record<string, string> = {
  "don't": "do not",
  "doesn't": "does not",
  "didn't": "did not",
  "can't": "cannot",
  "couldn't": "could not",
  "won't": "will not",
  "wouldn't": "would not",
  "shouldn't": "should not",
  "isn't": "is not",
  "aren't": "are not",
  "wasn't": "was not",
  "weren't": "were not",
  "hasn't": "has not",
  "haven't": "have not",
  "hadn't": "had not",
  "mustn't": "must not",
  "needn't": "need not",
  "i'm": "i am",
  "you're": "you are",
  "we're": "we are",
  "they're": "they are",
  "he's": "he is",
  "she's": "she is",
  "it's": "it is",
  "that's": "that is",
  "there's": "there is",
  "what's": "what is",
  "i've": "i have",
  "you've": "you have",
  "we've": "we have",
  "they've": "they have",
  "would've": "would have",
  "could've": "could have",
  "should've": "should have",
  "might've": "might have",
  "must've": "must have",
  "i'll": "i will",
  "you'll": "you will",
  "he'll": "he will",
  "she'll": "she will",
  "we'll": "we will",
  "they'll": "they will",
  "i'd": "i would",
  "you'd": "you would",
  "he'd": "he would",
  "she'd": "she would",
  "we'd": "we would",
  "they'd": "they would",
  "let's": "let us",
  "y'all": "you all",
};

/** Apostrophe-less spellings that are real words, so they are never expanded ("its", "were", "well"...). */
const REAL_WORDS = new Set(["its", "lets", "were", "well", "hell", "shell", "ill", "id", "wed", "shed", "hed"]);

/** "dont" -> "do not": contractions typed without the apostrophe, except real words. */
const BARE_CONTRACTIONS: Record<string, string> = Object.fromEntries(
  Object.entries(CONTRACTIONS)
    .map(([k, v]) => [k.replace(/'/g, ""), v] as const)
    .filter(([k]) => !REAL_WORDS.has(k)),
);

/**
 * Lowercase, trim, collapse spaces, unify curly apostrophes, strip punctuation
 * (keeping apostrophes), then expand contractions, also when typed without the apostrophe.
 */
export function normalizeAnswer(s: string): string {
  const cleaned = s
    .toLowerCase()
    .replace(/[\u2019\u2018]/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  return cleaned
    .split(" ")
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter(Boolean)
    .map((w) => (Object.hasOwn(CONTRACTIONS, w) ? CONTRACTIONS[w]! : Object.hasOwn(BARE_CONTRACTIONS, w) ? BARE_CONTRACTIONS[w]! : w))
    .join(" ");
}

function levenshtein(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]!;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]!;
      prev[j] = Math.min(prev[j]! + 1, prev[j - 1]! + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length]!;
}

/** Same word count; each word equal, or within 1 edit when longer than 6 letters. */
function tolerantMatch(accepted: string[], given: string[]): boolean {
  if (accepted.length !== given.length) return false;
  return accepted.every((w, i) => {
    const g = given[i]!;
    return w === g || (w.length > 6 && g.length > 6 && levenshtein(w, g) <= 1);
  });
}

export function gradeTypedAnswer(
  accepted: string[],
  given: string,
): { correct: boolean; suggested: Rating } {
  const g = normalizeAnswer(given);
  if (!g) return { correct: false, suggested: "again" };
  const norm = accepted.map(normalizeAnswer).filter(Boolean);
  if (norm.includes(g)) return { correct: true, suggested: "good" };
  const gw = g.split(" ");
  if (norm.some((a) => tolerantMatch(a.split(" "), gw))) return { correct: true, suggested: "hard" };
  return { correct: false, suggested: "again" };
}
