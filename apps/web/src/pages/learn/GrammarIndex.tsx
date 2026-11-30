import { Link } from "react-router-dom";
import { useGrammarIndex } from "../../api/grammar";

export function GrammarIndex() {
  const q = useGrammarIndex();
  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold">Grammar</h2>
        <Link to="/learn/compare" className="rounded-md border border-line px-3 py-2 text-sm">Compare expressions</Link>
      </div>
      {q.isLoading && <p>Loading...</p>}
      {q.isError && <p role="alert" className="text-red-600">Could not load the grammar library.</p>}
      {q.data?.categories.map((c) => (
        <section key={c.category} aria-label={c.category} className="flex flex-col gap-2">
          <h3 className="text-lg font-semibold">{c.category}</h3>
          <ul className="flex flex-col gap-2">
            {c.topics.map((t) => (
              <li key={t.slug}>
                <Link to={`/learn/grammar/${t.slug}`} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
                  <span>{t.title}</span>
                  <span className="flex items-center gap-2 text-xs">
                    <span className="rounded-full border border-line px-2 py-0.5">{t.cefr}</span>
                    {t.inSrs && <span className="rounded-full border border-accent px-2 py-0.5 text-accent">In SRS</span>}
                    {t.accuracy !== null && <span className="opacity-70">{Math.round(t.accuracy * 100)}% recent</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
