import { CEFR_LEVELS, ERROR_TAGS, type CefrLevel, type ErrorTag, type PlanBlock, type PlanMinutes, type Skill } from "@lla/shared";

export type PlanModule = "reviews" | "grammar" | "reading" | "vocab";

export type PlanInput = {
  minutes: PlanMinutes;
  dueCount: number;
  /** New (never reviewed) cards waiting in the queue. */
  newAvailable: number;
  /** New cards still allowed today. */
  newLimit: number;
  skills: { skill: Skill; cefr: CefrLevel; score: number }[];
  topErrors: { tag: ErrorTag; count: number }[];
  /** Most recent finished session first. */
  lastSessions: { perceivedDifficulty: number | null; accuracy: number | null }[];
  readingCefr: CefrLevel;
  lastActivityByModule: Partial<Record<PlanModule, Date>>;
  /** Reference time for "days since" reasons; without it those mentions are skipped. */
  now?: Date;
};

export const REVIEW_SECONDS_PER_CARD = 12;
export const REVIEW_SHARE_CAP = 0.4;
export const REINFORCEMENT_SHARE = 0.2;
export const READING_SHARE = 0.3;
const FATIGUE_DIFFICULTY = 4;
const FATIGUE_ACCURACY = 0.6;
const EASY_DIFFICULTY = 2;
const DAY_MS = 24 * 3600 * 1000;

const isHard = (s: PlanInput["lastSessions"][number]) =>
  (s.perceivedDifficulty !== null && s.perceivedDifficulty >= FATIGUE_DIFFICULTY) || (s.accuracy !== null && s.accuracy < FATIGUE_ACCURACY);

/** Fatigue: the last two finished sessions were both hard (perceived difficulty ≥ 4 or accuracy < 60%). */
export function isFatigued(lastSessions: PlanInput["lastSessions"]): boolean {
  return lastSessions.length >= 2 && lastSessions.slice(0, 2).every(isHard);
}

function nextLevel(cefr: CefrLevel): CefrLevel {
  return CEFR_LEVELS[Math.min(CEFR_LEVELS.indexOf(cefr) + 1, CEFR_LEVELS.length - 1)]!;
}

function daysSince(at: Date | undefined, now: Date | undefined): number | null {
  if (!at || !now) return null;
  return Math.floor((now.getTime() - at.getTime()) / DAY_MS);
}

/** The ~20% reinforcement block: grammar for a mapped error or a grammar weakness, vocabulary for a vocabulary weakness. */
function reinforcement(input: PlanInput): Pick<PlanBlock, "kind" | "reasonEs" | "target"> {
  const mapped = input.topErrors.find((e) => Object.hasOwn(ERROR_TAGS, e.tag) && ERROR_TAGS[e.tag].grammarTopicSlug);
  if (mapped) {
    const info = ERROR_TAGS[mapped.tag];
    return {
      kind: "grammar_reinforcement",
      reasonEs: `Porque fallas «${info.labelEs}» (${mapped.count} ${mapped.count === 1 ? "vez" : "veces"} en 30 días).`,
      target: { slug: info.grammarTopicSlug! },
    };
  }
  // No mapped error: reinforce the weakest of grammar and vocabulary (lower level, then lower score; ties → grammar).
  const candidates = input.skills.filter((s) => s.skill === "grammar" || s.skill === "vocabulary");
  const weakest = candidates.sort((a, b) =>
    CEFR_LEVELS.indexOf(a.cefr) - CEFR_LEVELS.indexOf(b.cefr) || a.score - b.score || (a.skill === "grammar" ? -1 : 1))[0];
  const cefr = weakest?.cefr ?? input.readingCefr;
  const level = candidates.length === 2 && candidates[0]!.cefr === candidates[1]!.cefr && candidates[0]!.score === candidates[1]!.score;
  if (!weakest || level) {
    return { kind: "grammar_reinforcement", reasonEs: `Sin errores frecuentes registrados: refuerza un tema de gramática de tu nivel (${cefr}).`, target: { cefr } };
  }
  if (weakest.skill === "vocabulary") {
    return {
      kind: "vocab_reinforcement",
      reasonEs: `Porque tu estimación más baja es vocabulario (${cefr}): repasa las palabras de tu diccionario.`,
      target: { cefr },
    };
  }
  return { kind: "grammar_reinforcement", reasonEs: `Porque tu estimación más baja es gramática (${cefr}): repasa un tema de ese nivel.`, target: { cefr } };
}

/**
 * Rule-based daily plan (spec §7.5). Integer minutes: reviews = min(ceil(due × 12 s), floor(40%)),
 * reinforcement = round(20%), reading = round(30%), and the remainder goes to new words (or production),
 * so the blocks always add up to exactly `minutes`. Zero-minute blocks are dropped.
 */
export function buildDailyPlan(input: PlanInput): PlanBlock[] {
  const { minutes } = input;
  const fatigued = isFatigued(input.lastSessions);
  const plan: PlanBlock[] = [];

  const reviewCap = Math.floor(minutes * REVIEW_SHARE_CAP);
  const reviewMinutes = Math.min(Math.ceil((input.dueCount * REVIEW_SECONDS_PER_CARD) / 60), reviewCap);
  if (reviewMinutes > 0) {
    const fits = Math.min(input.dueCount, Math.floor((reviewMinutes * 60) / REVIEW_SECONDS_PER_CARD));
    plan.push({
      kind: "reviews",
      minutes: reviewMinutes,
      reasonEs: fits < input.dueCount
        ? `Porque tienes ${input.dueCount} repasos vencidos; hoy caben unos ${fits}, empezando por los más olvidados.`
        : `Porque tienes ${input.dueCount} ${input.dueCount === 1 ? "repaso vencido" : "repasos vencidos"}.`,
      target: { count: fits },
    });
  }

  const reinforceMinutes = Math.round(minutes * REINFORCEMENT_SHARE);
  plan.push({ minutes: reinforceMinutes, ...reinforcement(input) });

  const last = input.lastSessions[0];
  const levelUp = !fatigued && last?.perceivedDifficulty != null && last.perceivedDifficulty <= EASY_DIFFICULTY;
  const readingCefr = levelUp ? nextLevel(input.readingCefr) : input.readingCefr;
  const readingMinutes = Math.round(minutes * READING_SHARE);
  const idle = daysSince(input.lastActivityByModule.reading, input.now);
  const readingReason = [
    levelUp && readingCefr !== input.readingCefr
      ? `La última sesión te resultó fácil: sube a ${readingCefr}.`
      : fatigued
        ? `Mantén tu nivel de lectura (${readingCefr}) porque las últimas sesiones fueron duras.`
        : `Input a tu nivel de lectura (${readingCefr}).`,
    idle !== null && idle >= 2 ? `Llevas ${idle} días sin leer.` : "",
  ].filter(Boolean).join(" ");
  plan.push({ kind: "reading", minutes: readingMinutes, reasonEs: readingReason, target: { cefr: readingCefr } });

  const rest = minutes - reviewMinutes - reinforceMinutes - readingMinutes;
  const newLimit = fatigued ? Math.floor(input.newLimit / 2) : input.newLimit;
  const newCount = Math.max(0, Math.min(input.newAvailable, newLimit));
  if (newCount > 0) {
    plan.push({
      kind: "new_words",
      minutes: rest,
      reasonEs: fatigued
        ? `Hasta ${newCount} palabras nuevas (la mitad de lo habitual por cansancio en las últimas sesiones).`
        : `Hasta ${newCount} palabras nuevas de tu diccionario.`,
      target: { count: newCount },
    });
  } else {
    plan.push({
      kind: "production",
      minutes: rest,
      reasonEs: input.newAvailable === 0
        ? "No te quedan palabras nuevas: usa lo aprendido escribiendo tus propias frases."
        : "Ya has llegado al límite de palabras nuevas de hoy: practica la producción.",
    });
  }

  return plan.filter((b) => b.minutes > 0);
}
