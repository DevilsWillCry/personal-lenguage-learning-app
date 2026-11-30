import { CEFR_LEVELS, READING_TOPICS, type CefrLevel } from "@lla/shared";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useReadings, type ReadingFilters } from "../../api/readings";
import { SourceBadge } from "../../components/SourceBadge";

type Option = { value: string; label: string };
const opts = (xs: readonly string[]): Option[] => xs.map((x) => ({ value: x, label: x }));

const FILTERS: { key: keyof ReadingFilters; label: string; options: Option[] }[] = [
  { key: "cefr", label: "Level", options: opts(CEFR_LEVELS) },
  { key: "topic", label: "Topic", options: opts(READING_TOPICS) },
  {
    key: "length", label: "Length",
    options: [{ value: "short", label: "Short (< 400 words)" }, { value: "medium", label: "Medium (400–899)" }, { value: "long", label: "Long (900+)" }],
  },
  { key: "maxDifficulty", label: "Max difficulty", options: [20, 30, 40, 50].map((n) => ({ value: String(n), label: `≤ ${n}` })) },
  {
    key: "sourceKind", label: "Source",
    options: [{ value: "authentic", label: "Authentic" }, { value: "ai_generated", label: "AI-generated" }, { value: "user", label: "Your text" }],
  },
];

const STATUS_LABEL = { unread: "", reading: "In progress", done: "Read" } as const;

export function Library() {
  // The dashboard plan links here with `?cefr=` to preselect the suggested level.
  const [params] = useSearchParams();
  const [filters, setFilters] = useState<ReadingFilters>(() => {
    const cefr = params.get("cefr");
    return CEFR_LEVELS.includes(cefr as CefrLevel) ? { cefr: cefr as CefrLevel } : {};
  });
  const list = useReadings(filters);

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold">Library</h2>
        <div className="flex gap-2">
          <Link to="/library/vocab" className="rounded-md border border-line px-3 py-2 text-sm">Personal dictionary</Link>
          <Link to="/library/add" className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white">Add your text</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
        {FILTERS.map((f) => (
          <label key={f.key} className="flex flex-col gap-1 text-xs">
            <span className="opacity-70">{f.label}</span>
            <select
              value={filters[f.key] ?? ""}
              onChange={(e) => setFilters((cur) => ({ ...cur, [f.key]: e.target.value || undefined }))}
              className="rounded-md border border-line bg-surface px-2 py-2 text-sm"
            >
              <option value="">Any</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        ))}
      </div>

      {list.isLoading && <p>Loading...</p>}
      {list.isError && <p role="alert" className="text-red-600">Could not load the library.</p>}
      {list.data?.length === 0 && <p className="opacity-70">No texts match these filters.</p>}
      <ul className="flex flex-col gap-2">
        {list.data?.map((r) => (
          <li key={r.id}>
            <Link to={`/library/readings/${encodeURIComponent(r.id)}`} className="flex flex-col gap-1 rounded-md border border-line px-3 py-3 hover:border-accent">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{r.title}</span>
                <SourceBadge kind={r.sourceKind} />
                {STATUS_LABEL[r.status] && <span className="rounded bg-accent/10 px-2 py-0.5 text-xs text-accent">{STATUS_LABEL[r.status]}</span>}
              </span>
              <span className="text-xs opacity-70">
                {r.cefr} · {r.topic} · {r.wordCount} words{r.difficulty !== null && ` · difficulty ${r.difficulty}/100`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
