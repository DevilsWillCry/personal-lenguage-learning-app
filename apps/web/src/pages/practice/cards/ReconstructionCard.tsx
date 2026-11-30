import type { ReviewPromptBody } from "@lla/shared";

type Props = { prompt: Extract<ReviewPromptBody, { kind: "reconstruction" }>; revealed: boolean; answer?: string };

export function ReconstructionCard({ prompt, revealed, answer }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm opacity-70">Put the words in order and type the sentence.</p>
      <ul className="flex flex-wrap gap-2" aria-label="Words">
        {prompt.words.map((w, i) => (
          <li key={`${w}-${i}`} className="rounded-md border border-line px-2 py-1">{w}</li>
        ))}
      </ul>
      {prompt.translationEs && <p className="text-sm opacity-70">{prompt.translationEs}</p>}
      {revealed && answer && <p className="border-t border-line pt-3 text-xl text-accent">{answer}</p>}
    </div>
  );
}
