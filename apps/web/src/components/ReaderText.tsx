import { memo, useMemo, type SyntheticEvent } from "react";
import { lemmatize, sentenceAt, tokenize, type ItemStatus } from "@lla/shared";

export type WordSelection = { term: string; sentence: string; offset: number };

type Props = {
  body: string;
  /** Lemma -> status of the user's saved items (from GET /api/readings/:id). */
  knownLemmas: Record<string, ItemStatus>;
  onSelect: (sel: WordSelection) => void;
  /** Sentence being read aloud, highlighted. */
  activeSentence?: number | null;
};

type Segment =
  | { word: false; text: string }
  | { word: true; text: string; start: number; sentence: number; lemma: string };

const MAX_EXPRESSION_WORDS = 8;
const EDGE_PUNCT = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

const CLASS_BY_KIND = {
  known: "known decoration-emerald-500/70 underline decoration-2 underline-offset-4",
  learning: "learning rounded-sm bg-amber-200/70 dark:bg-amber-400/30",
  unknown: "unknown",
} as const;

/** known = learned/mastered, learning = any other saved status, unknown = not saved. */
function kindOf(status: ItemStatus | undefined): keyof typeof CLASS_BY_KIND {
  if (!status) return "unknown";
  return status === "learned" || status === "mastered" ? "known" : "learning";
}

/** Word tokens become spans; runs of spaces/punctuation stay plain text nodes (fewer elements). */
function segment(body: string): Segment[] {
  const out: Segment[] = [];
  for (const t of tokenize(body)) {
    const prev = out[out.length - 1];
    if (t.isWord) out.push({ word: true, text: t.text, start: t.start, sentence: t.sentenceIndex, lemma: lemmatize(t.text) });
    else if (prev && !prev.word) prev.text += t.text;
    else out.push({ word: false, text: t.text });
  }
  return out;
}

/**
 * The reading text as React text nodes and spans (never parsed as HTML). Tapping a word selects it; selecting
 * several words selects the expression.
 */
export const ReaderText = memo(function ReaderText({ body, knownLemmas, onSelect, activeSentence = null }: Props) {
  const segments = useMemo(() => segment(body), [body]);

  // A drag/long-press selection over several words: the click handler does not fire for it.
  function selectExpression(e: SyntheticEvent<HTMLDivElement>) {
    const root = e.currentTarget;
    // Let touch selections settle before reading them.
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      if (!root.contains(range.commonAncestorContainer)) return;
      const term = sel.toString().replace(EDGE_PUNCT, "").replace(/\s+/g, " ").trim();
      const words = term.split(" ").length;
      if (!term || words < 2 || words > MAX_EXPRESSION_WORDS) return;
      const startEl = range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement;
      const anchor = startEl?.closest<HTMLElement>("[data-offset]");
      const offset = anchor ? Number(anchor.dataset.offset) : Math.max(0, body.indexOf(term));
      onSelect({ term, sentence: sentenceAt(body, offset), offset });
    }, 0);
  }

  return (
    <div lang="en" className="whitespace-pre-wrap" onMouseUp={selectExpression} onTouchEnd={selectExpression}>
      {segments.map((s, i) => {
        if (!s.word) return s.text;
        const active = activeSentence === s.sentence ? " bg-accent/15" : "";
        return (
          <span
            key={i}
            data-offset={s.start}
            className={`${CLASS_BY_KIND[kindOf(knownLemmas[s.lemma])]} cursor-pointer hover:bg-accent/10${active}`}
            onClick={() => {
              const sel = window.getSelection();
              if (sel && !sel.isCollapsed && /\s/.test(sel.toString().trim())) return; // an expression, handled above
              onSelect({ term: s.text, sentence: sentenceAt(body, s.start), offset: s.start });
            }}
          >
            {s.text}
          </span>
        );
      })}
    </div>
  );
});
