import { Link } from "react-router-dom";
import type { PlanBlock } from "@lla/shared";

const TITLE: Record<PlanBlock["kind"], string> = {
  reviews: "Reviews",
  grammar_reinforcement: "Grammar reinforcement",
  vocab_reinforcement: "Vocabulary reinforcement",
  reading: "Reading",
  new_words: "New words",
  production: "Production",
};

/** Where each block's activity lives in the app. */
export function blockHref(b: PlanBlock): string {
  switch (b.kind) {
    case "reviews":
      return "/practice/reviews";
    case "new_words":
      // The session takes the plan's new-card count (halved when fatigued), not the whole daily limit.
      return b.target?.count !== undefined ? `/practice/reviews?newLimit=${b.target.count}` : "/practice/reviews";
    case "grammar_reinforcement":
      return b.target?.slug ? `/learn/grammar/${encodeURIComponent(b.target.slug)}` : "/learn";
    case "vocab_reinforcement":
      return "/library/vocab";
    case "reading":
      return b.target?.cefr ? `/library?cefr=${b.target.cefr}` : "/library";
    case "production":
      return "/learn";
  }
}

function detail(b: PlanBlock): string | null {
  if (b.kind === "reading" && b.target?.cefr) return `Level ${b.target.cefr}`;
  if ((b.kind === "reviews" || b.kind === "new_words") && b.target?.count !== undefined) return `${b.target.count} cards`;
  if ((b.kind === "grammar_reinforcement" || b.kind === "vocab_reinforcement") && !b.target?.slug && b.target?.cefr) return `Level ${b.target.cefr}`;
  return null;
}

export function PlanBlocks({ plan }: { plan: PlanBlock[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {plan.map((b) => {
        const d = detail(b);
        return (
          <li key={b.kind}>
            <Link to={blockHref(b)} className="flex flex-col gap-1 rounded-lg border border-line px-3 py-3 hover:border-accent">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{TITLE[b.kind]}</span>
                <span className="shrink-0 text-sm tabular-nums">{b.minutes} min</span>
              </span>
              {d && <span className="text-xs opacity-70">{d}</span>}
              <span lang="es" className="text-sm opacity-80">{b.reasonEs}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
