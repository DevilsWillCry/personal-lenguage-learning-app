import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { vocabKeys, useVocabItem } from "../../api/vocab";
import { AudioButton } from "../../components/AudioButton";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-sm font-semibold uppercase tracking-wide opacity-70">{title}</h3>
      {children}
    </section>
  );
}

export function VocabCard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: item, isLoading, isError } = useVocabItem(id);
  const remove = useMutation({
    mutationFn: () => api<void>(`/api/vocab/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: vocabKeys.all });
      navigate("/library/vocab");
    },
  });

  if (isLoading) return <p>Loading...</p>;
  if (isError || !item) return <p role="alert">Word not found. <Link className="text-accent" to="/library/vocab">Back to list</Link></p>;

  const rel = (kind: string) => item.relations.filter((r) => r.relation === kind);

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-5">
      <Link to="/library/vocab" className="text-sm text-accent">Back to list</Link>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-3xl font-semibold">{item.term}</h2>
          <AudioButton term={item.term} audioUrl={item.audioUrl} />
        </div>
        <p className="flex flex-wrap gap-x-3 text-sm opacity-80">
          {item.ipa && <span>{item.ipa}</span>}
          {item.pos && <span>{item.pos}</span>}
          <span className="capitalize">{item.kind.replace("_", " ")}</span>
          {item.cefr && <span>{item.cefr}</span>}
          <span className="capitalize">Status: {item.status}</span>
        </p>
      </header>

      {item.senses.length > 0 && (
        <Section title="Meanings">
          <ol className="list-decimal pl-5">
            {item.senses.map((s) => (
              <li key={s.id} className="py-1">
                {s.definitionEn && <span>{s.definitionEn}</span>}
                {s.translationEs && <span className="ml-2 opacity-80">({s.translationEs})</span>}
                {s.usageContext && <span className="ml-2 text-sm opacity-70">{s.usageContext}</span>}
                {s.register !== "neutral" && <span className="ml-2 text-xs opacity-70">{s.register}</span>}
              </li>
            ))}
          </ol>
        </Section>
      )}

      {item.examples.length > 0 && (
        <Section title="Examples">
          <ul className="flex flex-col gap-2">
            {item.examples.map((x) => (
              <li key={x.id} className="rounded-md border border-line p-2">
                <p>{x.sentenceEn}</p>
                {x.translationEs && <p className="text-sm opacity-80">{x.translationEs}</p>}
                <p className="text-xs opacity-60">
                  {x.contextLabel && `${x.contextLabel} · `}
                  {x.origin.replace("_", " ")}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(["synonym", "antonym", "related", "variation"] as const).map((k) =>
        rel(k).length ? (
          <Section key={k} title={k === "synonym" ? "Synonyms" : k === "antonym" ? "Antonyms" : k === "related" ? "Related expressions" : "Variations"}>
            <p>{rel(k).map((r) => r.term).join(", ")}</p>
          </Section>
        ) : null,
      )}

      {item.mistakes.length > 0 && (
        <Section title="Common mistakes">
          <ul className="flex flex-col gap-2">
            {item.mistakes.map((m) => (
              <li key={m.id} className="rounded-md border border-line p-2">
                <p><span className="line-through opacity-70">{m.wrong}</span> {" -> "} <span className="font-medium">{m.right}</span></p>
                {m.explanation && <p className="text-sm opacity-80">{m.explanation}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {item.notes && <Section title="Notes"><p className="whitespace-pre-wrap">{item.notes}</p></Section>}

      <footer className="flex gap-2">
        <Link to={`/library/vocab/${item.id}/edit`} className="rounded-md border border-line px-3 py-2 text-sm">Edit</Link>
        <button
          type="button"
          disabled={remove.isPending}
          onClick={() => { if (window.confirm(`Delete "${item.term}" and its review cards?`)) remove.mutate(); }}
          className="rounded-md border border-red-600 px-3 py-2 text-sm text-red-600 disabled:opacity-50"
        >
          Delete
        </button>
      </footer>
      {remove.isError && <p role="alert" className="text-red-600">Could not delete.</p>}
    </article>
  );
}
