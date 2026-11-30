import { useState } from "react";

const LEVELS = [
  { value: 1, label: "Very easy" },
  { value: 2, label: "Easy" },
  { value: 3, label: "Right" },
  { value: 4, label: "Hard" },
  { value: 5, label: "Very hard" },
];

type Props = { busy: boolean; error: string | null; onSubmit: (difficulty: number) => void; onCancel: () => void };

/** Asks how hard the session felt (1–5) before closing it. */
export function SessionFinishDialog({ busy, error, onSubmit, onCancel }: Props) {
  const [value, setValue] = useState<number | null>(null);
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div role="dialog" aria-modal="true" aria-labelledby="finish-title" className="flex w-full max-w-sm flex-col gap-4 rounded-lg bg-surface p-4 shadow-lg">
        <h3 id="finish-title" className="text-lg font-semibold">How hard was this session?</h3>
        <div role="radiogroup" aria-label="Perceived difficulty" className="grid grid-cols-5 gap-2">
          {LEVELS.map((l) => (
            <button
              key={l.value}
              type="button"
              role="radio"
              aria-checked={value === l.value}
              aria-label={`${l.value} – ${l.label}`}
              onClick={() => setValue(l.value)}
              className={`rounded-md border py-3 text-lg font-semibold ${value === l.value ? "border-accent bg-accent text-white" : "border-line"}`}
            >
              {l.value}
            </button>
          ))}
        </div>
        <p className="flex justify-between text-xs opacity-70"><span>Very easy</span><span>Very hard</span></p>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-md border border-line px-3 py-2 text-sm">Cancel</button>
          <button
            type="button"
            disabled={value === null || busy}
            onClick={() => value !== null && onSubmit(value)}
            className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Finish session
          </button>
        </div>
      </div>
    </div>
  );
}
