export type Token = { text: string; start: number; end: number; isWord: boolean; sentenceIndex: number };

// Letters/digits with inner apostrophes or hyphens ("don’t", "well-known").
const WORD = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/uy;
const SENTENCE_END = /[.!?…]/;

/** Splits text into word and non-word tokens, tracking sentence numbers. Offsets are UTF-16 indices. */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let sentence = 0;
  let pendingBreak = false;
  while (i < text.length) {
    WORD.lastIndex = i;
    const m = WORD.exec(text);
    if (m) {
      if (pendingBreak) {
        sentence++;
        pendingBreak = false;
      }
      tokens.push({ text: m[0], start: i, end: i + m[0].length, isWord: true, sentenceIndex: sentence });
      i += m[0].length;
      continue;
    }
    const ch = text[i]!;
    if (SENTENCE_END.test(ch)) pendingBreak = true;
    tokens.push({ text: ch, start: i, end: i + 1, isWord: false, sentenceIndex: sentence });
    i++;
  }
  return tokens;
}

/** The sentence (trimmed, with its terminal punctuation) containing `offset`. */
export function sentenceAt(text: string, offset: number): string {
  const at = Math.min(Math.max(offset, 0), Math.max(text.length - 1, 0));
  let start = 0;
  for (let i = at - 1; i >= 0; i--) {
    if (SENTENCE_END.test(text[i]!)) {
      start = i + 1;
      break;
    }
  }
  let end = text.length;
  for (let i = at; i < text.length; i++) {
    if (SENTENCE_END.test(text[i]!)) {
      end = i + 1;
      while (end < text.length && SENTENCE_END.test(text[end]!)) end++;
      break;
    }
  }
  return text.slice(start, end).trim();
}
