import { eq } from "drizzle-orm";
import {
  ERROR_TAGS, gradeTypedAnswer, normalizeAnswer, type AssessmentBlock, type AssessmentResults, type CefrLevel, type ErrorTag,
} from "@lla/shared";
import type { DB } from "../db/client";
import { assessmentAnswers, assessmentItems } from "../db/schema";
import { ASSESSMENT_THRESHOLDS, nextGrammarLevel, scoreGrammar, scoreReading, scoreVocab } from "../domain/assessment";

export type BankItem = typeof assessmentItems.$inferSelect;
export type Answer = { itemId: string; response: string; correct: boolean };

type YesNoData = { word: string; real: boolean };
type RecallData = { definitionEn: string; accepted: string[] };
type GrammarData = { prompt: string; accepted: string[]; errorTag: string };
type TextData = { title: string; body: string };
type QuestionData = { textId: string; prompt: string; options: string[]; accepted: string[] };

/** The bank is ~150 rows and an assessment has one answer per item, so both fit comfortably in memory. */
const BANK_LIMIT = 1000;

export async function loadBank(db: DB): Promise<BankItem[]> {
  return db.select().from(assessmentItems).orderBy(assessmentItems.position).limit(BANK_LIMIT);
}

export async function loadAnswers(db: DB, assessmentId: string): Promise<Answer[]> {
  return db
    .select({ itemId: assessmentAnswers.itemId, response: assessmentAnswers.response, correct: assessmentAnswers.correct })
    .from(assessmentAnswers)
    .where(eq(assessmentAnswers.assessmentId, assessmentId))
    .limit(BANK_LIMIT);
}

export class InvalidAnswerError extends Error {}

/** Grades one answer against its bank item. Yes/no items need a boolean, the rest a string. */
export function gradeAnswer(item: BankItem | undefined, response: boolean | string): { response: string; correct: boolean } {
  if (!item) throw new InvalidAnswerError("Unknown assessment item");
  if (item.kind === "yesno") {
    if (typeof response !== "boolean") throw new InvalidAnswerError(`Item ${item.id} needs a yes/no answer`);
    return { response: response ? "yes" : "no", correct: response === (item.data as YesNoData).real };
  }
  if (item.kind === "reading_text") throw new InvalidAnswerError(`Item ${item.id} is not a question`);
  if (typeof response !== "string") throw new InvalidAnswerError(`Item ${item.id} needs a text answer`);
  const accepted = (item.data as RecallData | GrammarData | QuestionData).accepted;
  // Grammar tests the exact form ("had finishes" is wrong), so no typo tolerance; recall keeps it.
  if (item.kind === "grammar") {
    const given = normalizeAnswer(response);
    return { response, correct: given !== "" && accepted.some((a) => normalizeAnswer(a) === given) };
  }
  return { response, correct: gradeTypedAnswer(accepted, response).correct };
}

const GRAMMAR_LEVELS: readonly CefrLevel[] = ASSESSMENT_THRESHOLDS.grammar.levels;
const READING_LEVELS: readonly CefrLevel[] = ASSESSMENT_THRESHOLDS.reading.levels;
/** yes/no + recall + one block per grammar level + one per reading text. */
const TOTAL_BLOCKS = 2 + GRAMMAR_LEVELS.length + READING_LEVELS.length;

function grammarAnswers(bank: BankItem[], answered: Map<string, Answer>) {
  return bank.filter((i) => i.kind === "grammar" && answered.has(i.id)).map((i) => ({ cefr: i.cefr!, correct: answered.get(i.id)!.correct }));
}

/**
 * Next block: vocab yes/no -> vocab recall -> grammar by level (adaptive, ascending, early stop)
 * -> reading B1, B2, C1 -> done. Pure: everything comes from the bank and the answers so far.
 */
export function nextBlock(bank: BankItem[], answers: Answer[]): AssessmentBlock {
  const answered = new Map(answers.map((a) => [a.itemId, a]));
  const open = (pred: (i: BankItem) => boolean) => bank.filter((i) => pred(i) && !answered.has(i.id));
  let done = 0;
  const progress = () => done / TOTAL_BLOCKS;

  const yesno = open((i) => i.kind === "yesno");
  if (yesno.length) return { step: "vocab_yesno", progress: progress(), items: yesno.map((i) => ({ id: i.id, word: (i.data as YesNoData).word })) };
  done++;

  const recall = open((i) => i.kind === "recall");
  if (recall.length) {
    return {
      step: "vocab_recall", progress: progress(),
      items: recall.map((i) => {
        const d = i.data as RecallData;
        return { id: i.id, definitionEn: d.definitionEn, firstLetter: d.accepted[0]![0]! };
      }),
    };
  }
  done++;

  const level = nextGrammarLevel(grammarAnswers(bank, answered));
  if (level !== "stop") {
    const items = open((i) => i.kind === "grammar" && i.cefr === level);
    // A level the bank cannot complete (fewer items than expected) ends the grammar section.
    if (items.length) {
      done += GRAMMAR_LEVELS.indexOf(level);
      return { step: "grammar", progress: progress(), level, items: items.map((i) => ({ id: i.id, prompt: (i.data as GrammarData).prompt })) };
    }
  }
  done += GRAMMAR_LEVELS.length;

  for (const lvl of READING_LEVELS) {
    const questions = open((i) => i.kind === "reading_question" && i.cefr === lvl);
    const text = bank.find((i) => i.kind === "reading_text" && i.cefr === lvl);
    if (questions.length && text) {
      const t = text.data as TextData;
      return {
        step: "reading", progress: progress(), level: lvl, text: { title: t.title, body: t.body },
        questions: questions.map((q) => {
          const d = q.data as QuestionData;
          return { id: q.id, prompt: d.prompt, options: d.options };
        }),
      };
    }
    done++;
  }
  return { step: "done", progress: 1 };
}

export type GrammarMiss = { itemId: string; errorTag: ErrorTag; snippet: string; correction: string };

/** Scores a completed assessment and lists the grammar misses to log as error events. */
export function scoreAssessment(bank: BankItem[], answers: Answer[]): { results: AssessmentResults; grammarMisses: GrammarMiss[] } {
  const answered = new Map(answers.map((a) => [a.itemId, a]));
  const items = bank.filter((i) => answered.has(i.id));

  const vocab = ASSESSMENT_THRESHOLDS.vocab.bands.map((band) => {
    const inBand = items.filter((i) => i.band === band);
    const yn = (real: boolean) => Object.fromEntries(
      inBand.filter((i) => i.kind === "yesno" && (i.data as YesNoData).real === real)
        .map((i) => [(i.data as YesNoData).word, answered.get(i.id)!.response === "yes"]),
    );
    const recall = inBand.filter((i) => i.kind === "recall");
    return {
      band, real: yn(true), pseudo: yn(false),
      recallCorrect: recall.filter((i) => answered.get(i.id)!.correct).length, recallTotal: recall.length,
    };
  });

  const reading = READING_LEVELS.map((cefr) => {
    const qs = items.filter((i) => i.kind === "reading_question" && i.cefr === cefr);
    return { cefr, correct: qs.filter((i) => answered.get(i.id)!.correct).length, total: qs.length };
  }).filter((r) => r.total > 0);

  const grammarMisses: GrammarMiss[] = [];
  for (const i of items) {
    const a = answered.get(i.id)!;
    if (i.kind !== "grammar" || a.correct) continue;
    const d = i.data as GrammarData;
    if (!Object.hasOwn(ERROR_TAGS, d.errorTag)) continue;
    grammarMisses.push({
      itemId: i.id, errorTag: d.errorTag as ErrorTag,
      snippet: d.prompt.replace("___", `[${a.response.trim() || "…"}]`), correction: d.prompt.replace("___", d.accepted[0]!),
    });
  }

  return {
    results: { vocabulary: scoreVocab(vocab), grammar: scoreGrammar(grammarAnswers(bank, answered)), reading: scoreReading(reading) },
    grammarMisses,
  };
}
