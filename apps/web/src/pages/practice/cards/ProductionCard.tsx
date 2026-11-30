import type { ReviewPromptBody } from "@lla/shared";

type Props = { prompt: Extract<ReviewPromptBody, { kind: "production" }>; revealed: boolean };

export function ProductionCard({ prompt, revealed }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm opacity-70">Write your own sentence using:</p>
      <p className="text-3xl font-semibold">{prompt.term}</p>
      {prompt.meaning && <p className="text-sm opacity-80">Meaning: {prompt.meaning}</p>}
      {revealed && (
        <div className="flex flex-col gap-1 border-t border-line pt-3">
          <p className="text-sm font-semibold">Check your sentence:</p>
          <ul className="list-disc pl-5">
            {prompt.rubric.map((q) => <li key={q}>{q}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
