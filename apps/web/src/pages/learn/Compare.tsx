import { Link, useParams } from "react-router-dom";
import { useComparison } from "../../api/grammar";
import { Markdown } from "../../components/Markdown";

export function Compare() {
  const slug = useParams().slug!;
  const q = useComparison(slug);
  if (q.isLoading) return <p>Loading...</p>;
  if (q.isError || !q.data) return <p role="alert" className="text-red-600">Could not load this comparison.</p>;
  const c = q.data;
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Link to="/learn/compare" className="text-sm text-accent">← Compare expressions</Link>
        <h2 className="text-2xl font-semibold">{c.a} vs {c.b}</h2>
      </header>
      <Markdown>{c.explanationMd}</Markdown>
      {c.pairs.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-lg font-semibold">Side by side</h3>
          <ul className="flex flex-col gap-3">
            {c.pairs.map((p, i) => (
              <li key={i} className="flex flex-col gap-2 rounded-md border border-line p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <p><span className="mr-2 text-xs uppercase text-accent">{c.a}</span>{p.a}</p>
                  <p><span className="mr-2 text-xs uppercase text-accent">{c.b}</span>{p.b}</p>
                </div>
                {p.noteEs && <p className="text-sm opacity-80">{p.noteEs}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {c.topics.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-lg font-semibold">Related grammar</h3>
          <ul className="flex flex-wrap gap-2">
            {c.topics.map((t) => (
              <li key={t.slug}><Link to={`/learn/grammar/${t.slug}`} className="rounded-full border border-line px-3 py-1 text-sm">{t.title}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
