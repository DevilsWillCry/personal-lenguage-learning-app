import type { AssessmentAnswersInput } from "@lla/shared";
import { TypedAnswers } from "./TypedAnswers";

/** One grammar level: fill each "___" gap (hints in brackets). */
export function GrammarStep({ items, saving, onSubmit }: {
  items: { id: string; prompt: string }[];
  saving: boolean;
  onSubmit: (answers: AssessmentAnswersInput["answers"]) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">Write the words that fill the gap (___). Use the word in brackets in the correct form.</p>
      <TypedAnswers
        items={items.map((it) => ({ id: it.id, cue: <span lang="en">{it.prompt}</span> }))}
        saving={saving}
        submitLabel="Continue"
        onSubmit={onSubmit}
      />
    </div>
  );
}
