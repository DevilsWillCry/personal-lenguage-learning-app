/** Most study time credited to activity_log for one review or exercise attempt (5 min). */
export const MAX_ANSWER_SECONDS = 300;
/** Most study time credited for reading one text (1 h). */
export const MAX_READING_SECONDS = 3600;

/** Whole seconds credited as study time for a client-measured duration: 0 when absent, at most `maxSeconds`. */
export function creditedSeconds(durationMs: number | undefined, maxSeconds: number): number {
  return Math.min(Math.round(Math.max(0, durationMs ?? 0) / 1000), maxSeconds);
}
