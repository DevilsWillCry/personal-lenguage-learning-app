import type { ReviewPromptBody } from "@lla/shared";

type Props = { prompt: Extract<ReviewPromptBody, { kind: "recall" }>; revealed: boolean; answer?: string };

export function RecallCard({ prompt, revealed, answer }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm opacity-70">Type the English word or phrase.</p>
      <p className="text-2xl font-semibold">{prompt.cue}</p>
      {prompt.pos && <p className="text-sm opacity-70">{prompt.pos}</p>}
      {revealed && answer && <p className="border-t border-line pt-3 text-xl text-accent">{answer}</p>}
    </div>
  );
}
