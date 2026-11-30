import { CEFR_LEVELS, type CefrLevel } from "@lla/shared";

const ALPHA = 0.1;

/**
 * EMA of accuracy on items of known CEFR level (spec 7.3). Same-level items move the
 * score both ways; harder items only raise it; easier items only lower it.
 * Clamped to 0-100. Never changes `cefr` (band changes only come from an assessment).
 */
export function updateSkillScore(
  prev: { cefr: CefrLevel; score: number },
  accuracy: number,
  itemCefr: CefrLevel,
): { cefr: CefrLevel; score: number } {
  const target = Math.min(1, Math.max(0, accuracy)) * 100;
  const next = prev.score + ALPHA * (target - prev.score);
  const diff = CEFR_LEVELS.indexOf(itemCefr) - CEFR_LEVELS.indexOf(prev.cefr);
  let score = prev.score;
  if (diff === 0) score = next;
  else if (diff > 0) score = Math.max(prev.score, next);
  else score = Math.min(prev.score, next);
  return { cefr: prev.cefr, score: Math.min(100, Math.max(0, score)) };
}
