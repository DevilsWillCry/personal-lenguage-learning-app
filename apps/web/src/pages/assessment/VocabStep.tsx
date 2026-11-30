import { useEffect, useState } from "react";
import type { AssessmentAnswersInput } from "@lla/shared";
import { TypedAnswers } from "./TypedAnswers";

type Answers = AssessmentAnswersInput["answers"];

/** One word at a time: "I know it" / "I don't". Keys Y/N (or arrows). Sends the whole list at the end. */
export function VocabYesNoStep({ items, saving, onSubmit }: {
  items: { id: string; word: string }[];
  saving: boolean;
  onSubmit: (answers: Answers) => void;
}) {
  const [known, setKnown] = useState<boolean[]>([]);
  const index = known.length;
  const finished = index >= items.length;

  const answer = (k: boolean) => {
    if (finished) return;
    const next = [...known, k];
    setKnown(next);
    if (next.length === items.length) onSubmit(items.map((it, i) => ({ itemId: it.id, response: next[i]! })));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (k === "y" || k === "arrowright") answer(true);
      else if (k === "n" || k === "arrowleft") answer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (finished) {
    return (
      <div className="flex flex-col gap-3">
        <p className="opacity-70">{saving ? "Saving..." : "Done."}</p>
        {!saving && (
          <button type="button" onClick={() => onSubmit(items.map((it, i) => ({ itemId: it.id, response: known[i]! })))} className="self-start rounded-md border border-line px-3 py-1">
            Send again
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm opacity-80">Do you know this word? Some of them are not real English words.</p>
      <p className="text-xs opacity-60">Word {index + 1} of {items.length}</p>
      <p className="rounded-lg border border-line py-10 text-center text-3xl font-semibold" lang="en">{items[index]!.word}</p>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => answer(false)} className="rounded-md border border-line px-4 py-4 font-semibold">
          No <span className="text-xs opacity-60">(N)</span>
        </button>
        <button type="button" onClick={() => answer(true)} className="rounded-md bg-accent px-4 py-4 font-semibold text-white">
          I know it <span className="text-xs opacity-80">(Y)</span>
        </button>
      </div>
      {index > 0 && (
        <button type="button" onClick={() => setKnown(known.slice(0, -1))} className="self-start text-sm text-accent">
          Undo last answer
        </button>
      )}
    </div>
  );
}

/** Definition -> word, with the first letter as a cue. */
export function VocabRecallStep({ items, saving, onSubmit }: {
  items: { id: string; definitionEn: string; firstLetter: string }[];
  saving: boolean;
  onSubmit: (answers: Answers) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">Write the word that matches each definition.</p>
      <TypedAnswers
        items={items.map((it) => ({
          id: it.id,
          cue: (
            <>
              {it.definitionEn} <span className="opacity-60">(starts with “{it.firstLetter}”)</span>
            </>
          ),
        }))}
        saving={saving}
        submitLabel="Continue"
        onSubmit={onSubmit}
      />
    </div>
  );
}
