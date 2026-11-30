type Props = { term: string; audioUrl?: string | null };

/** Plays the recorded audio, or falls back to the browser's speech synthesis. */
export function AudioButton({ term, audioUrl }: Props) {
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
  if (!audioUrl && !canSpeak) return null;

  function play() {
    if (audioUrl) {
      void new Audio(audioUrl).play().catch(() => undefined);
      return;
    }
    const u = new SpeechSynthesisUtterance(term);
    u.lang = "en-US";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  return (
    <button type="button" onClick={play} aria-label={`Play pronunciation of ${term}`} className="rounded-md border border-line px-2 py-1 text-sm">
      Listen
    </button>
  );
}
