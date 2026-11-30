import { IRREGULARS } from "./irregulars";

const VOWELS = /[aeiou]/;
/** Words ending in -ing/-ed/-s that are not inflections. */
const NOT_INFLECTED = new Set([
  "during", "morning", "evening", "thing", "something", "nothing", "anything", "everything", "king",
  "spring", "string", "wing", "need", "speed", "seed", "weed", "bed", "red", "shed", "hundred",
  "news", "series", "species", "always", "perhaps", "bus", "gas", "plus", "focus", "status",
  "address", "business", "class", "pass", "access", "process", "success", "less", "unless",
  "across", "does", "analysis", "basis", "this", "his", "its", "yes", "us", "ceiling", "building",
]);
/** Stems that lost a final "e" (creating -> creat -> create). */
const E_STEMS = new Set([
  "creat", "manag", "handl", "chang", "arrang", "challeng", "exchang", "engag", "charg", "merg",
  "serv", "sav", "mov", "clos", "shar", "stat", "writ", "tak", "mak", "liv", "lov", "hop", "lik",
  "provid", "decid", "includ", "requir", "ensur", "configur", "secur", "describ", "improv",
  "produc", "reduc", "introduc", "involv", "solv", "resolv", "receiv", "believ", "achiev",
]);
/** Plurals whose base ends in -o or -s and takes -es. */
const ES_STRIP = new Set(["potatoes", "tomatoes", "heroes", "echoes", "vetoes", "buses", "gases", "focuses", "bonuses"]);
const DOUBLE_KEEP = new Set(["l", "s", "z", "f"]);

/** Restores the consonant/"e" lost when stripping -ing/-ed. */
function fixStem(stem: string): string {
  const n = stem.length;
  const last = stem[n - 1]!;
  if (n >= 3 && last === stem[n - 2] && !VOWELS.test(last) && !DOUBLE_KEEP.has(last)) {
    return stem.slice(0, -1); // stopp -> stop
  }
  if (E_STEMS.has(stem)) return `${stem}e`;
  if (/[^aeiou]l$/.test(stem) && /(bl|pl|gl|tl|dl|kl|fl|zl)$/.test(stem)) return `${stem}e`;
  if (n >= 5 && /[^aeiou]at$/.test(stem)) return `${stem}e`; // updat -> update
  if (n <= 4 && /[^aeiou][aeiou][^aeiouwxy]$/.test(stem) && !/(en|er|on|it|et|el)$/.test(stem)) return `${stem}e`;
  return stem;
}

/** Lemma of a single English word. Heuristic, no dictionary: irregular table plus suffix rules. */
export function lemmatize(word: string): string {
  const w = word.toLowerCase().replace(/’/g, "'");
  const irregular = IRREGULARS[w];
  if (irregular !== undefined) return irregular;
  if (w.length < 4 || NOT_INFLECTED.has(w) || w.includes("'")) return w;

  if (w.endsWith("ies") && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith("ied") && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith("ing")) {
    const stem = w.slice(0, -3);
    return stem.length >= 3 && VOWELS.test(stem) ? fixStem(stem) : w;
  }
  if (w.endsWith("ed")) {
    const stem = w.slice(0, -2);
    return stem.length >= 3 && VOWELS.test(stem) ? fixStem(stem) : w;
  }
  if (/(ss|us|is)$/.test(w)) return w;
  if (ES_STRIP.has(w) || /(ss|sh|x|zz)es$/.test(w)) return w.slice(0, -2);
  if (/ches$/.test(w) && !/(ache|cache|niche|quiche|avalanche|panache)s$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s")) return w.slice(0, -1);
  return w;
}

/** Dedup key for a word or phrase: every word lemmatized, joined by single spaces. */
export function lemmaKey(term: string): string {
  return term
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(lemmatize)
    .join(" ");
}
