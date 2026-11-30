import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { AssessmentAnswersInput, AssessmentBlock } from "@lla/shared";
import { assessmentKeys, finishAssessment, submitAnswers, useNextBlock } from "../../api/assessment";
import { GrammarStep } from "./GrammarStep";
import { ReadingStep } from "./ReadingStep";
import { VocabRecallStep, VocabYesNoStep } from "./VocabStep";

type Answers = AssessmentAnswersInput["answers"];

const SECTION: Record<AssessmentBlock["step"], string> = {
  vocab_yesno: "Vocabulary",
  vocab_recall: "Vocabulary",
  grammar: "Grammar",
  reading: "Reading",
  done: "Finishing",
};

function ProgressBar({ value }: { value: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Assessment progress" className="h-2 w-full overflow-hidden rounded-full bg-line">
      <div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Walks the blocks the server hands out. Answers are saved per block; correctness is never shown here. */
export function AssessmentRun() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const next = useNextBlock(id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const finishing = useRef(false);
  const block = next.data;

  const finish = async () => {
    if (finishing.current) return;
    finishing.current = true;
    setError(null);
    try {
      await finishAssessment(id);
      navigate(`/assessment/${id}/result`, { replace: true });
    } catch (e) {
      finishing.current = false;
      setError((e as Error).message || "Could not finish the assessment");
    }
  };

  useEffect(() => {
    if (block?.step === "done") void finish();
  }, [block?.step]);

  const submit = async (answers: Answers) => {
    setSaving(true);
    setError(null);
    try {
      await submitAnswers(id, answers);
      await qc.invalidateQueries({ queryKey: assessmentKeys.next(id) });
      window.scrollTo?.({ top: 0 });
    } catch (e) {
      setError((e as Error).message || "Could not save your answers");
    } finally {
      setSaving(false);
    }
  };

  if (next.isPending) return <p className="opacity-70">Loading...</p>;
  if (next.isError || !block) {
    return (
      <div role="alert" className="flex flex-col gap-3">
        <p>Could not load the assessment.</p>
        <button type="button" onClick={() => void next.refetch()} className="self-start rounded-md border border-line px-3 py-1">Retry</button>
      </div>
    );
  }

  const stepKey = block.step === "grammar" || block.step === "reading" ? `${block.step}:${block.level}` : block.step;
  const onSubmit = (a: Answers) => void submit(a);

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-5">
      <header className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold">{SECTION[block.step]}</span>
          <span className="opacity-70">{Math.round(block.progress * 100)}%</span>
        </div>
        <ProgressBar value={block.progress} />
      </header>

      {block.step === "vocab_yesno" && <VocabYesNoStep key={stepKey} items={block.items} saving={saving} onSubmit={onSubmit} />}
      {block.step === "vocab_recall" && <VocabRecallStep key={stepKey} items={block.items} saving={saving} onSubmit={onSubmit} />}
      {block.step === "grammar" && <GrammarStep key={stepKey} items={block.items} saving={saving} onSubmit={onSubmit} />}
      {block.step === "reading" && <ReadingStep key={stepKey} block={block} saving={saving} onSubmit={onSubmit} />}
      {block.step === "done" && !error && <p className="opacity-70">Calculating your results...</p>}

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-md border border-line p-3 text-sm">
          <span>{error}</span>
          {block.step === "done" && (
            <button type="button" onClick={() => void finish()} className="rounded-md border border-line px-3 py-1">Retry</button>
          )}
        </div>
      )}
    </section>
  );
}
