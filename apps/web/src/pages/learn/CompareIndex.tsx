import { Link } from "react-router-dom";
import { useComparisons } from "../../api/grammar";

export function CompareIndex() {
  const q = useComparisons();
  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-4">
      <Link to="/learn" className="text-sm text-accent">← Grammar</Link>
      <h2 className="text-2xl font-semibold">Compare expressions</h2>
      {q.isLoading && <p>Loading...</p>}
      {q.isError && <p role="alert" className="text-red-600">Could not load the comparisons.</p>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {q.data?.map((c) => (
          <li key={c.slug}>
            <Link to={`/learn/compare/${c.slug}`} className="block rounded-md border border-line px-3 py-2">{c.a} vs {c.b}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
