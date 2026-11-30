import { useState, type FormEvent, type ReactNode } from "react";
import type { AssessmentAnswersInput } from "@lla/shared";

export type TypedItem = { id: string; cue: ReactNode };

/** A list of gap/recall items answered by typing; blanks are sent as "don't know". No grading here. */
export function TypedAnswers({ items, saving, submitLabel, onSubmit }: {
  items: TypedItem[];
  saving: boolean;
  submitLabel: string;
  onSubmit: (answers: AssessmentAnswersInput["answers"]) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!saving) onSubmit(items.map((it) => ({ itemId: it.id, response: (values[it.id] ?? "").trim() })));
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        {items.map((it, i) => (
          <li key={it.id} className="flex flex-col gap-2 rounded-lg border border-line p-4">
            <label htmlFor={`ans-${it.id}`} className="flex gap-2">
              <span className="opacity-60">{i + 1}.</span>
              <span>{it.cue}</span>
            </label>
            <input
              id={`ans-${it.id}`}
              value={values[it.id] ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, [it.id]: e.target.value }))}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={200}
              className="w-full rounded-md border border-line bg-transparent px-3 py-2 text-lg"
            />
          </li>
        ))}
      </ol>
      <p className="text-xs opacity-60">Leave a gap blank if you don't know it.</p>
      <button type="submit" disabled={saving} className="rounded-md bg-accent px-4 py-3 font-semibold text-white disabled:opacity-60">
        {saving ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
