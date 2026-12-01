import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tokenize, type ReadingProgressInput } from "@lla/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MAX_DURATION_MS, readingKeys, saveProgress, useReading } from "../../api/readings";
import { ReaderText, type WordSelection } from "../../components/ReaderText";
import { SourceBadge } from "../../components/SourceBadge";
import { WordPanel } from "../../components/WordPanel";

/** Sentence texts in order (index = token sentenceIndex). */
function sentencesOf(body: string): string[] {
  const out: string[] = [];
  for (const t of tokenize(body)) out[t.sentenceIndex] = (out[t.sentenceIndex] ?? "") + t.text;
  return out.map((s) => s.trim());
}

/** Reads the text aloud sentence by sentence with the browser's speech synthesis, when available. */
function useReadAloud(body: string) {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  const sentences = useMemo(() => sentencesOf(body), [body]);
  const [current, setCurrent] = useState<number | null>(null);
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current++;
    if (supported) window.speechSynthesis.cancel();
    setCurrent(null);
  }, [supported]);

  const speakFrom = useCallback((i: number, id: number) => {
    if (id !== run.current) return;
    if (i >= sentences.length) return setCurrent(null);
    if (!sentences[i]) return speakFrom(i + 1, id);
    const u = new SpeechSynthesisUtterance(sentences[i]);
    u.lang = "en-US";
    u.onend = () => speakFrom(i + 1, id);
    u.onerror = () => {
      if (id === run.current) setCurrent(null);
    };
    setCurrent(i);
    window.speechSynthesis.speak(u);
  }, [sentences]);

  const start = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    speakFrom(0, ++run.current);
  }, [supported, speakFrom]);

  useEffect(() => stop, [stop]);
  return { supported, current, start, stop };
}

const AI_NOTE = "Requires AI (Phase 2)";

export function Reader() {
  const id = useParams().id!;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const q = useReading(id);
  const [sel, setSel] = useState<WordSelection | null>(null);
  const progress = useMutation({ mutationFn: (p: ReadingProgressInput) => saveProgress(id, p) });
  // Time on the page, reported when the text is finished (the server credits at most an hour).
  const [openedAt] = useState(() => Date.now());
  const aloud = useReadAloud(q.data?.reading.body ?? "");

  const status = q.data?.progress.status;
  const { mutate: markProgress } = progress;
  useEffect(() => {
    if (status === "unread") markProgress({ status: "reading", position: 0 });
  }, [status, markProgress]);

  const onSelect = useCallback((s: WordSelection) => {
    setSel(s);
    if (status !== "done") markProgress({ status: "reading", position: s.offset });
  }, [status, markProgress]);

  if (q.isLoading) return <p>Loading...</p>;
  if (q.isError || !q.data) return <p role="alert" className="text-red-600">Could not load this text.</p>;
  const { reading, knownLemmas } = q.data;

  const finish = () =>
    progress.mutate(
      { status: "done", position: reading.body.length, durationMs: Math.min(Math.max(0, Date.now() - openedAt), MAX_DURATION_MS) },
      {
        onSuccess: () => {
          void qc.invalidateQueries({ queryKey: readingKeys.all });
          navigate(`/library/readings/${encodeURIComponent(id)}/activities`);
        },
      },
    );

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 md:grid md:grid-cols-[minmax(0,68ch)_20rem] md:items-start md:gap-8">
      <article className="flex flex-col gap-4">
        <header className="flex flex-col gap-2">
          <Link to="/library" className="text-sm text-accent">← Library</Link>
          <h2 className="text-2xl font-semibold">{reading.title}</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <SourceBadge kind={reading.sourceKind} />
            <span className="opacity-70">
              {reading.cefr} · {reading.topic} · {reading.wordCount} words{reading.difficulty !== null && ` · difficulty ${reading.difficulty}/100`}
            </span>
          </div>
          {reading.pedagogicalGoal && <p className="text-sm opacity-80">{reading.pedagogicalGoal}</p>}
          {(reading.author || reading.sourceUrl || reading.license) && (
            <p className="text-xs opacity-70">
              {reading.author && <>By {reading.author}. </>}
              {reading.sourceUrl && /^https?:\/\//i.test(reading.sourceUrl) && <a href={reading.sourceUrl} target="_blank" rel="noreferrer noopener" className="underline">Source</a>}
              {reading.license && <> · {reading.license}</>}
            </p>
          )}
        </header>

        <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Reading tools">
          {aloud.current === null ? (
            <button
              type="button"
              onClick={aloud.start}
              disabled={!aloud.supported}
              title={aloud.supported ? undefined : "Speech synthesis is not available in this browser"}
              className="rounded-md border border-line px-3 py-1.5 text-sm disabled:opacity-50"
            >
              Read aloud
            </button>
          ) : (
            <button type="button" onClick={aloud.stop} className="rounded-md border border-accent px-3 py-1.5 text-sm text-accent">Stop reading</button>
          )}
          {["Translate in context", "Explain grammar"].map((label) => (
            <button key={label} type="button" disabled title={AI_NOTE} className="rounded-md border border-line px-3 py-1.5 text-sm opacity-50">
              {label} <span className="text-xs">· {AI_NOTE}</span>
            </button>
          ))}
        </div>

        <p className="text-xs opacity-70">
          Tap a word, or select several words, to look it up and save it with its sentence.{" "}
          <span className="rounded-sm bg-amber-200/70 px-1 dark:bg-amber-400/30">learning</span>{" "}
          <span className="underline decoration-emerald-500/70 decoration-2 underline-offset-4">known</span>
        </p>

        <div className="max-w-[68ch] font-serif text-[19px] leading-[1.6]">
          <ReaderText body={reading.body} knownLemmas={knownLemmas} onSelect={onSelect} activeSentence={aloud.current} />
        </div>

        <button type="button" onClick={finish} disabled={progress.isPending} className="self-start rounded-md bg-accent px-4 py-2 font-medium text-white disabled:opacity-50">
          Finish and practise
        </button>
      </article>

      {sel && (
        <div className="fixed inset-x-0 bottom-0 z-50 max-h-[65vh] overflow-y-auto rounded-t-xl border-t border-line bg-surface p-3 shadow-2xl md:sticky md:top-4 md:z-auto md:max-h-[calc(100vh-2rem)] md:rounded-md md:border-0 md:p-0 md:shadow-none">
          <div className="mb-2 flex justify-end">
            <button type="button" onClick={() => setSel(null)} className="rounded-md border border-line px-2 py-1 text-sm">Close</button>
          </div>
          <WordPanel
            key={`${sel.term}:${sel.offset}`}
            term={sel.term}
            sentence={sel.sentence}
            source={{ type: "reading", id: reading.id, offset: sel.offset }}
            onSaved={() => void qc.invalidateQueries({ queryKey: readingKeys.item(id) })}
          />
        </div>
      )}
    </div>
  );
}
