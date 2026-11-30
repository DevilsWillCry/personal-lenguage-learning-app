import { ITEM_STATUSES } from "@lla/shared";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useVocabList, useVocabStats } from "../../api/vocab";

const FILTERS = ["", ...ITEM_STATUSES, "pending"] as const;
const LABEL: Record<string, string> = { "": "All" };

export function VocabList() {
  const [status, setStatus] = useState<string>("");
  const [q, setQ] = useState("");
  const stats = useVocabStats();
  const list = useVocabList(status, q.trim());
  const total = stats.data ? ITEM_STATUSES.reduce((n, s) => n + stats.data[s], 0) : undefined;

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold">Personal dictionary</h2>
        <Link to="/library/vocab/new" className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white">
          Add word
        </Link>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => {
          const count = f === "" ? total : stats.data?.[f];
          const active = status === f;
          return (
            <button
              key={f || "all"}
              type="button"
              aria-pressed={active}
              onClick={() => setStatus(f)}
              className={`rounded-full border px-3 py-1 text-sm capitalize ${active ? "border-accent font-semibold text-accent" : "border-line"}`}
            >
              {LABEL[f] ?? f} {count !== undefined && <span className="opacity-70">({count})</span>}
            </button>
          );
        })}
      </div>

      <input
        type="search"
        aria-label="Search words"
        placeholder="Search words"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="rounded-md border border-line bg-transparent px-3 py-2"
      />

      {list.isLoading && <p>Loading...</p>}
      {list.isError && <p role="alert" className="text-red-600">Could not load words.</p>}
      {list.data && list.data.length === 0 && (
        <p className="opacity-70">{status || q ? "No words match." : "No words yet. Add one or save words while reading."}</p>
      )}
      <ul className="flex flex-col divide-y divide-line rounded-md border border-line">
        {list.data?.map((i) => (
          <li key={i.id}>
            <Link to={`/library/vocab/${i.id}`} className="flex items-center justify-between gap-2 px-3 py-3">
              <span>
                <span className="font-medium">{i.term}</span>
                {i.ipa && <span className="ml-2 text-sm opacity-70">{i.ipa}</span>}
                {i.pos && <span className="ml-2 text-xs opacity-70">{i.pos}</span>}
              </span>
              <span className="flex items-center gap-2 text-xs">
                {i.pending && <span className="rounded bg-accent/10 px-2 py-0.5 text-accent">due</span>}
                {i.cefr && <span className="opacity-70">{i.cefr}</span>}
                <span className="rounded border border-line px-2 py-0.5 capitalize">{i.status}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
