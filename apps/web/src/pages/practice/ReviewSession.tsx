import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { gradeTypedAnswer, RATINGS, type Rating, type ReviewInput, type ReviewPrompt } from "@lla/shared";
import { ApiError } from "../../api/client";
import { reviewKeys, submitReview, useReviewQueue } from "../../api/reviews";
import { vocabKeys } from "../../api/vocab";
import { ClozeCard } from "./cards/ClozeCard";
import { GrammarClozeCard } from "./cards/GrammarClozeCard";
import { ProductionCard } from "./cards/ProductionCard";
import { RecallCard } from "./cards/RecallCard";
import { RecognitionCard } from "./cards/RecognitionCard";
import { ReconstructionCard } from "./cards/ReconstructionCard";

const LABEL: Record<Rating, string> = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };

function newKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function CardFace({ card, revealed }: { card: ReviewPrompt; revealed: boolean }) {
  const p = card.prompt;
  const answer = card.accepted?.[0];
  switch (p.kind) {
    case "recognition": return <RecognitionCard prompt={p} revealed={revealed} />;
    case "recall": return <RecallCard prompt={p} revealed={revealed} answer={answer} />;
    case "cloze": return <ClozeCard prompt={p} revealed={revealed} answer={answer} />;
    case "production": return <ProductionCard prompt={p} revealed={revealed} />;
    case "reconstruction": return <ReconstructionCard prompt={p} revealed={revealed} answer={answer} />;
    case "grammar": return <GrammarClozeCard prompt={p} revealed={revealed} accepted={card.accepted} />;
  }
}

/**
 * A rejected request that will fail the same way again: 4xx except timeout (408), rate limit (429) and
 * expired session (401, which redirects to the login and should keep the answer for later).
 */
export function isFinalFailure(err: unknown): boolean {
  return err instanceof ApiError && err.status >= 400 && err.status < 500 && ![401, 408, 429].includes(err.status);
}

/**
 * One card: answer, reveal with a suggested rating, then rate. Failed saves keep the answer and reuse the key;
 * a save the server rejects for good skips the card (`onSkip`).
 */
function CardRunner({ card, onDone, onSkip }: { card: ReviewPrompt; onDone: () => void; onSkip: () => void }) {
  const typed = card.accepted !== undefined;
  const hasInput = typed || card.cardType === "production";
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [suggested, setSuggested] = useState<Rating | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const idempotencyKey = useRef(newKey());
  const shownAt = useRef(Date.now());
  const responseMs = useRef(0);
  const lastPayload = useRef<ReviewInput | null>(null);

  const reveal = () => {
    if (revealed) return;
    responseMs.current = Date.now() - shownAt.current;
    if (typed) setSuggested(gradeTypedAnswer(card.accepted!, answer).suggested);
    setRevealed(true);
  };

  const send = async (payload: ReviewInput) => {
    lastPayload.current = payload;
    setSaving(true);
    setFailed(false);
    try {
      await submitReview(card.cardId, payload);
      onDone();
    } catch (err) {
      if (isFinalFailure(err)) return onSkip();
      setFailed(true);
      setSaving(false);
    }
  };

  const rate = (rating: Rating) => {
    if (!revealed || saving) return;
    void send({
      rating,
      responseText: hasInput && answer.trim() ? answer : undefined,
      responseMs: Math.min(responseMs.current, 3_600_000),
      idempotencyKey: idempotencyKey.current,
      ...(card.exerciseId ? { exerciseId: card.exerciseId } : {}),
    });
  };

  const retry = () => {
    if (lastPayload.current && !saving) void send(lastPayload.current);
  };

  // Latest handlers for the window listener, which is registered once.
  const keys = useRef({ reveal, rate, retry, revealed, suggested, failed });
  keys.current = { reveal, rate, retry, revealed, suggested, failed };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = keys.current;
      const inField = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (!k.revealed) {
        if (e.key === "Enter" && !inField) {
          e.preventDefault();
          k.reveal();
        }
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 4) {
        e.preventDefault();
        k.rate(RATINGS[n - 1]!);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (k.failed) k.retry();
        else if (k.suggested) k.rate(k.suggested);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onFieldKey = (e: ReactKeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || revealed) return;
    // In the sentence box, plain Enter adds a line; Ctrl/Cmd+Enter reveals.
    if (e.currentTarget instanceof HTMLTextAreaElement && !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    reveal();
  };

  const field = "w-full rounded-md border border-line bg-transparent px-3 py-2 text-lg";

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border border-line p-4">
        <CardFace card={card} revealed={revealed} />
      </div>

      {typed && (
        <label className="flex flex-col gap-1">
          <span className="text-sm opacity-70">Your answer</span>
          <input
            autoFocus
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className={field}
            value={answer}
            readOnly={revealed}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={onFieldKey}
          />
        </label>
      )}
      {card.cardType === "production" && (
        <label className="flex flex-col gap-1">
          <span className="text-sm opacity-70">Your sentence</span>
          <textarea
            autoFocus
            rows={3}
            className={field}
            value={answer}
            readOnly={revealed}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={onFieldKey}
          />
        </label>
      )}

      {!revealed ? (
        <button type="button" onClick={reveal} className="rounded-md bg-accent px-4 py-3 font-semibold text-white">
          {typed ? "Check" : "Show answer"}
        </button>
      ) : (
        <div className="flex flex-col gap-2">
          {suggested && <p className="text-sm">Suggested: {LABEL[suggested]}</p>}
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="Rate your answer">
            {RATINGS.map((r, i) => (
              <button
                key={r}
                type="button"
                disabled={saving}
                onClick={() => rate(r)}
                aria-label={LABEL[r]}
                className={`flex flex-col items-center rounded-md border px-2 py-3 ${
                  r === suggested ? "border-accent font-semibold text-accent" : "border-line"
                }`}
              >
                <span>{LABEL[r]}</span>
                <span className="text-xs opacity-60">{i + 1}</span>
              </button>
            ))}
          </div>
          <p className="text-xs opacity-60">Keys 1–4 rate{suggested ? ", Enter accepts the suggestion" : ""}.</p>
        </div>
      )}

      {saving && <p className="text-sm opacity-70">Saving...</p>}
      {failed && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-md border border-line p-3 text-sm">
          <span>Your answer could not be saved. It is kept here.</span>
          <button type="button" onClick={retry} className="rounded-md border border-line px-3 py-1">Retry</button>
        </div>
      )}
    </div>
  );
}

/** `?newLimit=N` (from the plan's new-words block): a non-negative integer, otherwise ignored. */
function parseNewLimit(raw: string | null): number | undefined {
  if (raw === null || !/^\d+$/.test(raw)) return undefined;
  return Number(raw);
}

export function ReviewSession() {
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const { data, isLoading, isError, refetch, isFetching } = useReviewQueue(parseNewLimit(params.get("newLimit")));
  const [index, setIndex] = useState(0);
  const [reviewed, setReviewed] = useState(0);
  const [skipped, setSkipped] = useState(false);

  if (isLoading) return <p>Loading reviews...</p>;
  if (isError) {
    return (
      <p role="alert">
        Could not load your reviews.{" "}
        <button type="button" className="text-accent" onClick={() => void refetch()}>Try again</button>
      </p>
    );
  }

  const cards = data ?? [];
  const current = cards[index];

  const done = () => {
    setReviewed((n) => n + 1);
    setIndex((i) => i + 1);
    setSkipped(false);
    void qc.invalidateQueries({ queryKey: vocabKeys.all });
  };

  const skip = () => {
    setIndex((i) => i + 1);
    setSkipped(true);
  };

  const more = async () => {
    await qc.resetQueries({ queryKey: reviewKeys.queue });
    setIndex(0);
  };

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <header className="flex items-baseline justify-between">
        <h2 className="text-2xl font-semibold">Reviews</h2>
        {current && <span className="text-sm opacity-70">{index + 1} / {cards.length}</span>}
      </header>
      {skipped && <p role="status" className="text-sm opacity-80">The last card could not be saved and was skipped.</p>}
      {current ? (
        <CardRunner key={`${current.cardId}-${index}`} card={current} onDone={done} onSkip={skip} />
      ) : (
        <div className="flex flex-col gap-3">
          <p>{reviewed ? `Session complete. You reviewed ${reviewed} card${reviewed === 1 ? "" : "s"}.` : "Nothing to review right now."}</p>
          <div className="flex gap-3">
            <button type="button" disabled={isFetching} onClick={() => void more()} className="rounded-md border border-line px-3 py-2">
              Check for more
            </button>
            <Link to="/practice" className="rounded-md px-3 py-2 text-accent">Back to Practice</Link>
          </div>
        </div>
      )}
    </section>
  );
}
