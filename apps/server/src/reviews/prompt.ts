import { z } from "zod";
import { lemmaKey, PRODUCTION_RUBRIC, tokenize, type CardType, type ReviewPrompt } from "@lla/shared";

export type ItemSource = {
  term: string;
  ipa: string | null;
  pos: string | null;
  senses: { definitionEn: string | null; translationEs: string | null }[];
  examples: { sentenceEn: string; translationEs: string | null }[];
};

export type TopicExercise = { id: string; type: string; prompt: unknown; answer: unknown };

type Built = Pick<ReviewPrompt, "prompt" | "accepted">;
type Rand = () => number;

const BLANK = "_____";

const ExercisePromptJson = z.object({
  text: z.string().min(1),
  instruction: z.string().optional(),
  words: z.array(z.string()).optional(),
});
const ExerciseAnswerJson = z.object({
  accepted: z.array(z.string().min(1)).min(1),
  errorTag: z.string().optional(),
});
export type ExerciseAnswer = z.infer<typeof ExerciseAnswerJson>;

export function parseExerciseAnswer(answer: unknown): ExerciseAnswer | null {
  const parsed = ExerciseAnswerJson.safeParse(answer);
  return parsed.success ? parsed.data : null;
}

function shuffle<T>(xs: T[], rand: Rand): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const pickOne = <T>(xs: T[], rand: Rand): T | undefined => xs[Math.floor(rand() * xs.length)];

function meaningOf(item: ItemSource): string | null {
  const s = item.senses.find((x) => x.translationEs || x.definitionEn);
  return s ? (s.translationEs || s.definitionEn) : null;
}

/** Finds the term (or an inflected form of a single-word term) in a sentence. */
function findTerm(sentence: string, term: string): { start: number; end: number } | null {
  const t = term.trim().toLowerCase();
  if (t.includes(" ")) {
    const at = sentence.toLowerCase().indexOf(t);
    return at >= 0 ? { start: at, end: at + t.length } : null;
  }
  const key = lemmaKey(t);
  const tok = tokenize(sentence).find((x) => x.isWord && (x.text.toLowerCase() === t || lemmaKey(x.text.toLowerCase()) === key));
  return tok ? { start: tok.start, end: tok.end } : null;
}

function buildCloze(item: ItemSource, rand: Rand): Built {
  for (const ex of shuffle(item.examples, rand)) {
    const hit = findTerm(ex.sentenceEn, item.term);
    if (hit) {
      const answer = ex.sentenceEn.slice(hit.start, hit.end);
      return {
        prompt: {
          kind: "cloze",
          sentence: ex.sentenceEn.slice(0, hit.start) + BLANK + ex.sentenceEn.slice(hit.end),
          cue: meaningOf(item),
          translationEs: ex.translationEs,
        },
        accepted: [...new Set([answer, item.term])],
      };
    }
  }
  // No example contains the term: fall back to the meaning as the cue.
  return { prompt: { kind: "cloze", sentence: null, cue: meaningOf(item), translationEs: null }, accepted: [item.term] };
}

/** Fewest words a sentence needs to make a reconstruction (reorder) card worth doing. */
export const MIN_RECONSTRUCTION_WORDS = 3;

const wordsOf = (sentence: string) => sentence.split(/\s+/).filter(Boolean);

/** Whether an example sentence can back a reconstruction card. */
export function isReconstructable(sentence: string): boolean {
  return wordsOf(sentence).length >= MIN_RECONSTRUCTION_WORDS;
}

function buildReconstruction(item: ItemSource, rand: Rand): Built {
  const long = item.examples.filter((x) => isReconstructable(x.sentenceEn));
  const ex = pickOne(long.length ? long : item.examples, rand);
  const sentence = ex?.sentenceEn ?? item.term;
  const words = wordsOf(sentence);
  let shuffled = shuffle(words, rand);
  if (words.length > 1 && shuffled.join(" ") === words.join(" ")) shuffled = [...words.slice(1), words[0]!];
  return { prompt: { kind: "reconstruction", words: shuffled, translationEs: ex?.translationEs ?? null }, accepted: [sentence] };
}

function buildItemPrompt(cardType: CardType, item: ItemSource, rand: Rand): Built | null {
  switch (cardType) {
    case "recognition":
      return {
        prompt: {
          kind: "recognition",
          term: item.term,
          ipa: item.ipa,
          example: pickOne(item.examples, rand)?.sentenceEn ?? null,
          meanings: item.senses.flatMap((s) => {
            const parts = [s.definitionEn, s.translationEs && `(${s.translationEs})`].filter(Boolean);
            return parts.length ? [parts.join(" ")] : [];
          }),
        },
      };
    case "recall":
      return { prompt: { kind: "recall", cue: meaningOf(item) ?? "(no meaning saved)", pos: item.pos }, accepted: [item.term] };
    case "cloze":
      return buildCloze(item, rand);
    case "production":
      return { prompt: { kind: "production", term: item.term, meaning: meaningOf(item), rubric: PRODUCTION_RUBRIC } };
    case "reconstruction":
      return buildReconstruction(item, rand);
    default:
      return null;
  }
}

function buildExercisePrompt(ex: TopicExercise): Built | null {
  const p = ExercisePromptJson.safeParse(ex.prompt);
  const a = parseExerciseAnswer(ex.answer);
  if (!p.success || !a) return null;
  return {
    prompt: {
      kind: "grammar",
      exerciseType: ex.type,
      instruction: p.data.instruction ?? null,
      text: p.data.text,
      words: p.data.words ?? null,
    },
    accepted: a.accepted,
  };
}

/**
 * Builds the front/back of a card for its modality. Returns null when the source cannot
 * produce one (unsupported modality or malformed exercise). `accepted` is omitted on self-assessed cards.
 */
export function buildPrompt(cardType: CardType, source: ItemSource | TopicExercise, rand: Rand = Math.random): Built | null {
  if (cardType === "grammar_cloze") return "id" in source ? buildExercisePrompt(source) : null;
  return "term" in source ? buildItemPrompt(cardType, source, rand) : null;
}
