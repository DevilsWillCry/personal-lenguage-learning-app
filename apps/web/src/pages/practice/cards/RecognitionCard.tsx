import type { ReviewPromptBody } from "@lla/shared";

type Props = { prompt: Extract<ReviewPromptBody, { kind: "recognition" }>; revealed: boolean };

export function RecognitionCard({ prompt, revealed }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm opacity-70">What does it mean?</p>
      <p className="text-3xl font-semibold">{prompt.term}</p>
      {prompt.ipa && <p className="text-sm opacity-70">{prompt.ipa}</p>}
      {prompt.example && <p className="italic">{prompt.example}</p>}
      {revealed && (
        <ul className="list-disc border-t border-line pl-5 pt-3">
          {prompt.meanings.length ? prompt.meanings.map((m) => <li key={m}>{m}</li>) : <li>No meaning saved yet.</li>}
        </ul>
      )}
    </div>
  );
}
