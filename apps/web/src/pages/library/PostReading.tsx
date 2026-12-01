import { useMutation } from "@tanstack/react-query";
import type { ActivityExercise, ExerciseAttemptInput, Rating } from "@lla/shared";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { MAX_DURATION_MS, submitAttempt, useReading, useReadingActivities } from "../../api/readings";

const RUBRIC = ["Did I answer what was asked?", "Is my meaning clear and my grammar correct?", "Did I reuse words or ideas from the text?"];
const RATINGS: { value: Rating; label: string }[] = [
  { value: "again", label: "Not yet" }, { value: "hard", label: "With effort" }, { value: "good", label: "Good" }, { value: "easy", label: "Very good" },
];

/**
 * Attempt submission that also reports the time spent answering, measured from the first interaction
 * (`touch`) to the submit, so questions shown together do not all count the whole page time.
 */
function useAttempt(id: string) {
  const startedAt = useRef<number | null>(null);
  const mutation = useMutation({ mutationFn: (input: ExerciseAttemptInput) => submitAttempt(id, input) });
  const touch = () => {
    startedAt.current ??= Date.now();
  };
  const send = (input: { response: string; selfRating?: Rating }) =>
    mutation.mutate({ ...input, ...(startedAt.current !== null ? { durationMs: Math.min(Math.max(0, Date.now() - startedAt.current), MAX_DURATION_MS) } : {}) });
  return { ...mutation, touch, send };
}

function Feedback({ result }: { result: { isCorrect: boolean | null; explanation: string | null; correctAnswer: string | null } }) {
  if (result.isCorrect === null) return <p role="status" className="text-sm">Saved. AI feedback arrives in Phase 2.</p>;
  return (
    <div role="status" className={`text-sm ${result.isCorrect ? "text-emerald-700 dark:text-emerald-300" : "text-red-600"}`}>
      <p className="font-medium">{result.isCorrect ? "Correct." : `Not quite.${result.correctAnswer ? ` Answer: ${result.correctAnswer}` : ""}`}</p>
      {result.explanation && <p className="opacity-80">{result.explanation}</p>}
    </div>
  );
}

/** Auto-graded: multiple choice when the question has options, typed otherwise (also gap fills). */
export function GradedQuestion({ ex, label }: { ex: Pick<ActivityExercise, "id" | "options">; label: ReactNode }) {
  const [answer, setAnswer] = useState("");
  const attempt = useAttempt(ex.id);
  const done = attempt.isSuccess;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (answer.trim() && !attempt.isPending && !done) attempt.send({ response: answer });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-md border border-line p-3">
      <fieldset disabled={done} className="flex flex-col gap-2">
        <legend className="mb-1 font-medium">{label}</legend>
        {ex.options ? (
          ex.options.map((opt) => (
            <label key={opt} className="flex items-start gap-3 rounded-md border border-line px-3 py-2">
              <input type="radio" name={ex.id} value={opt} checked={answer === opt} onChange={() => { attempt.touch(); setAnswer(opt); }} className="mt-1" />
              <span>{opt}</span>
            </label>
          ))
        ) : (
          <input aria-label="Your answer" value={answer} onChange={(e) => { attempt.touch(); setAnswer(e.target.value); }} className="rounded-md border border-line bg-surface px-3 py-2" />
        )}
      </fieldset>
      {!done && (
        <button type="submit" disabled={!answer.trim() || attempt.isPending} className="self-start rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          Check
        </button>
      )}
      {attempt.data && <Feedback result={attempt.data} />}
      {attempt.isError && <p role="alert" className="text-sm text-red-600">Could not save your answer.</p>}
    </form>
  );
}

/** Open question or summary: saved and self-assessed with a visible rubric (AI correction comes in Phase 2). */
export function SelfAssessed({ ex, title, rubric = RUBRIC }: { ex: Pick<ActivityExercise, "id" | "text">; title: string; rubric?: string[] }) {
  const [text, setText] = useState("");
  const [rating, setRating] = useState<Rating | null>(null);
  const attempt = useAttempt(ex.id);
  const done = attempt.isSuccess;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim() && rating && !attempt.isPending && !done) attempt.send({ response: text, selfRating: rating });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-md border border-line p-3">
      <h4 className="font-medium">{title}</h4>
      <p>{ex.text}</p>
      <textarea aria-label={title} rows={5} disabled={done} value={text} onChange={(e) => { attempt.touch(); setText(e.target.value); }} className="rounded-md border border-line bg-surface px-3 py-2" />
      <ul className="list-disc pl-5 text-sm opacity-80">{rubric.map((r) => <li key={r}>{r}</li>)}</ul>
      <div role="group" aria-label="Rate your answer" className="flex flex-wrap gap-2">
        {RATINGS.map((r) => (
          <button
            key={r.value}
            type="button"
            aria-pressed={rating === r.value}
            disabled={done}
            onClick={() => setRating(r.value)}
            className={`rounded-full border px-3 py-1 text-sm ${rating === r.value ? "border-accent font-semibold text-accent" : "border-line"}`}
          >
            {r.label}
          </button>
        ))}
      </div>
      {!done && (
        <button type="submit" disabled={!text.trim() || !rating || attempt.isPending} className="self-start rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          Save
        </button>
      )}
      {attempt.data && <Feedback result={attempt.data} />}
      {attempt.isError && <p role="alert" className="text-sm text-red-600">Could not save your answer.</p>}
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold">{title}</h3>
      {children}
    </section>
  );
}

export function PostReading() {
  const id = useParams().id!;
  const reading = useReading(id);
  const q = useReadingActivities(id);
  const readerPath = `/library/readings/${encodeURIComponent(id)}`;

  if (q.isLoading) return <p>Loading...</p>;
  if (q.isError || !q.data) return <p role="alert" className="text-red-600">Could not load the activities.</p>;
  const a = q.data;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Link to={readerPath} className="text-sm text-accent">← Back to the text</Link>
        <h2 className="text-2xl font-semibold">After reading{reading.data && `: ${reading.data.reading.title}`}</h2>
      </header>

      <Section title="Comprehension">
        {a.questions.length === 0 && <p className="text-sm opacity-70">This text has no comprehension questions.</p>}
        {a.questions.map((ex, i) => (
          <GradedQuestion key={ex.id} ex={ex} label={<>{i + 1}. {ex.kind === "main_idea" && <span className="mr-1 text-xs uppercase text-accent">Main idea</span>}{ex.text}</>} />
        ))}
      </Section>

      <Section title="Fill the gaps">
        {a.clozes.length === 0 ? (
          <p className="text-sm opacity-70">Save words while reading to practise them here in the sentences where you found them.</p>
        ) : (
          a.clozes.map((ex) => <GradedQuestion key={ex.id} ex={ex} label={<span className="font-serif text-lg">{ex.text}</span>} />)
        )}
      </Section>

      {a.openQuestion && (
        <Section title="Your opinion">
          <SelfAssessed ex={a.openQuestion} title="Open question" />
        </Section>
      )}
      <Section title="Summary">
        <SelfAssessed ex={a.summary} title="Summary" />
      </Section>

      <Link to="/library" className="self-start rounded-md border border-line px-3 py-2 text-sm">Back to the library</Link>
    </div>
  );
}
