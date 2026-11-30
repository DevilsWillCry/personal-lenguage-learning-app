import type { ReviewPromptBody } from "@lla/shared";

type Props = { prompt: Extract<ReviewPromptBody, { kind: "grammar" }>; revealed: boolean; accepted?: string[] };

const DEFAULT_INSTRUCTION: Record<string, string> = {
  cloze: "Fill in the gap.",
  transform: "Rewrite the sentence.",
  reorder: "Put the words in order.",
};

export function GrammarClozeCard({ prompt, revealed, accepted }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm opacity-70">{prompt.instruction ?? DEFAULT_INSTRUCTION[prompt.exerciseType] ?? "Answer the exercise."}</p>
      <p className="text-xl">{prompt.text}</p>
      {prompt.words && (
        <ul className="flex flex-wrap gap-2" aria-label="Words">
          {prompt.words.map((w, i) => (
            <li key={`${w}-${i}`} className="rounded-md border border-line px-2 py-1">{w}</li>
          ))}
        </ul>
      )}
      {revealed && accepted && (
        <ul className="border-t border-line pt-3 text-xl text-accent">
          {accepted.map((a) => <li key={a}>{a}</li>)}
        </ul>
      )}
    </div>
  );
}
