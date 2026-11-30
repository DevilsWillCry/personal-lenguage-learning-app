import { lemmatize, tokenize, type Token } from "@lla/shared";

export type ClozeTerm = { itemId: string; lemma: string };
export type Cloze = { itemId: string; sentence: string; blanked: string; accepted: string[] };

const BLANK = "____";

/**
 * Template cloze exercises (no AI): for each term, the first sentence of `body` containing a form of its lemma
 * (consecutive words for a multi-word lemma) with that form blanked; the form as written is the accepted answer.
 * Terms without a match are skipped; at most `max` exercises. One pass over the text builds a lemma index,
 * so each term only checks the positions of its first word.
 */
export function buildClozeExercises(body: string, terms: ClozeTerm[], max = 5): Cloze[] {
  const tokens = tokenize(body);
  const words = tokens.filter((t) => t.isWord);
  const lemmas = words.map((w) => lemmatize(w.text));
  const positions = new Map<string, number[]>();
  lemmas.forEach((l, i) => {
    const list = positions.get(l);
    if (list) list.push(i);
    else positions.set(l, [i]);
  });
  const out: Cloze[] = [];

  for (const term of terms) {
    if (out.length >= max) break;
    const parts = term.lemma.split(" ").filter(Boolean);
    if (!parts.length) continue;
    const at = findSequence(lemmas, words, parts, positions.get(parts[0]!) ?? []);
    if (at === -1) continue;
    const first = words[at]!;
    const last = words[at + parts.length - 1]!;
    const [start, end] = sentenceBounds(tokens, first.sentenceIndex);
    const sentence = body.slice(start, end);
    out.push({
      itemId: term.itemId,
      sentence,
      blanked: `${body.slice(start, first.start)}${BLANK}${body.slice(last.end, end)}`,
      accepted: [body.slice(first.start, last.end)],
    });
  }
  return out;
}

/** First of `starts` where `parts` match consecutive lemmas inside one sentence, or -1. */
function findSequence(lemmas: string[], words: Token[], parts: string[], starts: number[]): number {
  outer: for (const i of starts) {
    if (i + parts.length > lemmas.length) break;
    for (let j = 1; j < parts.length; j++) {
      if (lemmas[i + j] !== parts[j] || words[i + j]!.sentenceIndex !== words[i]!.sentenceIndex) continue outer;
    }
    return i;
  }
  return -1;
}

/** [start, end) of a sentence: from its first word to its last non-space token. */
function sentenceBounds(tokens: Token[], sentenceIndex: number): [number, number] {
  let start = -1;
  let end = 0;
  for (const t of tokens) {
    if (t.sentenceIndex < sentenceIndex) continue;
    if (t.sentenceIndex > sentenceIndex) break;
    if (start === -1 && t.isWord) start = t.start;
    if (start !== -1 && t.text.trim()) end = t.end;
  }
  return [start, end];
}
