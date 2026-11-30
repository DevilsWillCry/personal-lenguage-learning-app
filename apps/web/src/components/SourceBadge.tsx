import type { SourceKind } from "@lla/shared";

const LABEL: Record<SourceKind, string> = { authentic: "Authentic", ai_generated: "AI-generated", user: "Your text" };
const STYLE: Record<SourceKind, string> = {
  authentic: "border-emerald-500/50 text-emerald-700 dark:text-emerald-300",
  ai_generated: "border-sky-500/50 text-sky-700 dark:text-sky-300",
  user: "border-accent/50 text-accent",
};

/** Visible origin of a reading (spec §8). */
export function SourceBadge({ kind }: { kind: SourceKind }) {
  return <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${STYLE[kind]}`}>{LABEL[kind]}</span>;
}
