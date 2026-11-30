import type { ReviewPromptBody } from "@lla/shared";

type Props = { prompt: Extract<ReviewPromptBody, { kind: "cloze" }>; revealed: boolean; answer?: string };

export function ClozeCard({ prompt, revealed, answer }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm opacity-70">Fill in the gap.</p>
      {prompt.sentence && <p className="text-xl">{prompt.sentence}</p>}
      {prompt.cue && <p className="text-sm opacity-80">Meaning: {prompt.cue}</p>}
      {revealed && (
        <div className="flex flex-col gap-1 border-t border-line pt-3">
          {answer && <p className="text-xl text-accent">{answer}</p>}
          {prompt.translationEs && <p className="text-sm opacity-70">{prompt.translationEs}</p>}
        </div>
      )}
    </div>
  );
}
