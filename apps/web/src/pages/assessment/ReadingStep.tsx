import { useState, type FormEvent } from "react";
import type { AssessmentAnswersInput, AssessmentBlock } from "@lla/shared";

/** One text and its multiple-choice questions. Unanswered questions are sent blank. */
export function ReadingStep({ block, saving, onSubmit }: {
  block: Extract<AssessmentBlock, { step: "reading" }>;
  saving: boolean;
  onSubmit: (answers: AssessmentAnswersInput["answers"]) => void;
}) {
  const [chosen, setChosen] = useState<Record<string, string>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!saving) onSubmit(block.questions.map((q) => ({ itemId: q.id, response: chosen[q.id] ?? "" })));
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <article lang="en" className="flex flex-col gap-3 rounded-lg border border-line p-4">
        <h3 className="text-lg font-semibold">{block.text.title}</h3>
        {block.text.body.split(/\n\s*\n/).map((para, i) => (
          <p key={i} className="leading-relaxed">{para}</p>
        ))}
      </article>
      <ol className="flex flex-col gap-4">
        {block.questions.map((q, i) => (
          <li key={q.id}>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 font-medium">{i + 1}. {q.prompt}</legend>
              {q.options.map((opt) => (
                <label key={opt} className="flex items-start gap-3 rounded-md border border-line px-3 py-2">
                  <input
                    type="radio"
                    name={q.id}
                    value={opt}
                    checked={chosen[q.id] === opt}
                    onChange={() => setChosen((c) => ({ ...c, [q.id]: opt }))}
                    className="mt-1"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </fieldset>
          </li>
        ))}
      </ol>
      <button type="submit" disabled={saving} className="rounded-md bg-accent px-4 py-3 font-semibold text-white disabled:opacity-60">
        {saving ? "Saving..." : "Continue"}
      </button>
    </form>
  );
}
