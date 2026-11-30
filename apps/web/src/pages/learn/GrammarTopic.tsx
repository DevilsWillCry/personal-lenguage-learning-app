import type { GrammarDetail } from "@lla/shared";
import { tokenize } from "@lla/shared";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useAddToReviews, useGrammarTopic } from "../../api/grammar";
import { Markdown } from "../../components/Markdown";
import { WordPanel } from "../../components/WordPanel";
import { GradedQuestion, SelfAssessed } from "../library/PostReading";

const RUBRIC = ["Did I use the structure from this topic?", "Is my meaning clear?", "Did I avoid the common mistakes above?"];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-lg font-semibold">{title}</h3>
      {children}
    </section>
  );
}

type Picked = { term: string; sentence: string };

/** Each word is a button (text only, never HTML); tapping opens the word panel. */
function TappableSentence({ sentence, onPick }: { sentence: string; onPick: (p: Picked) => void }) {
  return (
    <p className="font-serif text-lg">
      {tokenize(sentence).map((t, i) =>
        t.isWord ? (
          <button key={i} type="button" onClick={() => onPick({ term: t.text, sentence })} className="rounded-sm hover:bg-amber-200/70 dark:hover:bg-amber-400/30">{t.text}</button>
        ) : (
          <span key={i}>{t.text}</span>
        ),
      )}
    </p>
  );
}

function Examples({ topicId, examples }: { topicId: string; examples: GrammarDetail["examples"] }) {
  const [pick, setPick] = useState<Picked | null>(null);
  return (
    <>
      <ul className="flex flex-col gap-3">
        {examples.map((e) => (
          <li key={e.id} className="flex flex-col gap-0.5">
            <TappableSentence sentence={e.sentenceEn} onPick={setPick} />
            {e.translationEs && <span className="text-sm opacity-70">{e.translationEs}</span>}
            {e.contextLabel && <span className="text-xs uppercase opacity-60">{e.contextLabel}</span>}
          </li>
        ))}
      </ul>
      {pick && (
        <div className="rounded-md border border-line p-3">
          <div className="mb-2 flex justify-end">
            <button type="button" onClick={() => setPick(null)} className="rounded-md border border-line px-2 py-1 text-sm">Close</button>
          </div>
          <WordPanel key={`${pick.term}:${pick.sentence}`} term={pick.term} sentence={pick.sentence} source={{ type: "grammar", id: topicId }} />
        </div>
      )}
    </>
  );
}

export function GrammarTopic() {
  const slug = useParams().slug!;
  const q = useGrammarTopic(slug);
  const add = useAddToReviews(slug);

  if (q.isLoading) return <p>Loading...</p>;
  if (q.isError || !q.data) return <p role="alert" className="text-red-600">Could not load this topic.</p>;
  const { topic, examples, mistakes, exercises, freeProduction, inSrs } = q.data;

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Link to="/learn" className="text-sm text-accent">← Grammar</Link>
        <h2 className="text-2xl font-semibold">{topic.title}</h2>
        <p className="text-sm opacity-70">{topic.category} · {topic.cefr}</p>
      </header>

      <Section title="Explanation"><Markdown>{topic.explanationMd}</Markdown></Section>
      {topic.structureMd && <Section title="Structure"><Markdown>{topic.structureMd}</Markdown></Section>}
      {topic.contrastsMd && <Section title="Contrasts"><Markdown>{topic.contrastsMd}</Markdown></Section>}
      {examples.length > 0 && <Section title="Examples"><Examples topicId={`topic:${topic.slug}`} examples={examples} /></Section>}
      {topic.situationsMd && <Section title="Situations"><Markdown>{topic.situationsMd}</Markdown></Section>}
      {mistakes.length > 0 && (
        <Section title="Common mistakes">
          <ul className="flex flex-col gap-3">
            {mistakes.map((m) => (
              <li key={m.id} className="flex flex-col gap-0.5 rounded-md border border-line p-3">
                <span className="text-red-600 line-through">{m.wrong}</span>
                <span className="text-emerald-700 dark:text-emerald-300">{m.right}</span>
                {m.explanation && <span className="text-sm opacity-80">{m.explanation}</span>}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {exercises.length > 0 && (
        <Section title="Exercises">
          {exercises.map((ex, i) => (
            <GradedQuestion
              key={ex.id}
              ex={{ id: ex.id, options: null }}
              label={
                <span className="flex flex-col gap-1">
                  <span>{i + 1}. {ex.instruction}</span>
                  {ex.words && <span className="flex flex-wrap gap-1">{ex.words.map((w, j) => <span key={j} className="rounded border border-line px-2 text-sm">{w}</span>)}</span>}
                  <span className="font-serif text-lg">{ex.text}</span>
                </span>
              }
            />
          ))}
        </Section>
      )}
      {freeProduction && (
        <Section title="Free production">
          <SelfAssessed ex={{ id: freeProduction.id, text: freeProduction.text }} title="Your turn" rubric={RUBRIC} />
        </Section>
      )}

      <div className="flex flex-col items-start gap-2">
        {inSrs || add.isSuccess ? (
          <p role="status" className="text-sm">In your reviews.</p>
        ) : (
          <button type="button" disabled={add.isPending} onClick={() => add.mutate()} className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white disabled:opacity-50">
            Add to reviews
          </button>
        )}
        {add.isError && <p role="alert" className="text-sm text-red-600">Could not add this topic to reviews.</p>}
      </div>
    </article>
  );
}
