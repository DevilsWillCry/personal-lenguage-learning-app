import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { startAssessment } from "../../api/assessment";

const PARTS = [
  { name: "Vocabulary", detail: "Say which words you know, then recall a few from their definition." },
  { name: "Grammar", detail: "Fill in the gaps. It gets harder as you go and stops when it gets too hard." },
  { name: "Reading", detail: "Read three short texts and answer the questions." },
];

export function AssessmentIntro() {
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      const { id } = await startAssessment();
      navigate(`/assessment/${id}`);
    } catch (e) {
      setError((e as Error).message || "Could not start the assessment");
      setStarting(false);
    }
  };

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">Placement assessment</h2>
        <p className="opacity-80">About 20 minutes. It sets your starting level for vocabulary, grammar and reading.</p>
      </header>
      <ol className="flex flex-col gap-3">
        {PARTS.map((p, i) => (
          <li key={p.name} className="rounded-lg border border-line p-4">
            <p className="font-semibold">{i + 1}. {p.name}</p>
            <p className="text-sm opacity-80">{p.detail}</p>
          </li>
        ))}
      </ol>
      <ul className="list-disc pl-5 text-sm opacity-80">
        <li>You will not see whether an answer is right until the end.</li>
        <li>Answer honestly: some words in the list are not real English words.</li>
        <li>If you don't know an answer, leave it blank.</li>
      </ul>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button
        type="button"
        onClick={() => void start()}
        disabled={starting}
        className="rounded-md bg-accent px-4 py-3 font-semibold text-white disabled:opacity-60"
      >
        {starting ? "Starting..." : "Start"}
      </button>
    </section>
  );
}
