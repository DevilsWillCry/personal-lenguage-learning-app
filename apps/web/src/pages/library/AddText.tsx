import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CEFR_LEVELS, MAX_READING_CHARS, READING_TOPICS, type CefrLevel, type ReadingTopic } from "@lla/shared";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { createReading, readingKeys } from "../../api/readings";

const field = "rounded-md border border-line bg-surface px-3 py-2";

/** Paste your own text into the library (sourceKind "user"). */
export function AddText() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState<ReadingTopic>(READING_TOPICS[0]);
  const [cefr, setCefr] = useState<CefrLevel | "">("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [license, setLicense] = useState("");
  const [body, setBody] = useState("");
  const tooLong = body.length > MAX_READING_CHARS;

  const create = useMutation({
    mutationFn: () => createReading({ title, topic, body, cefr: cefr || undefined, sourceUrl: sourceUrl.trim() || undefined, license: license.trim() || undefined }),
    onSuccess: async (r) => {
      await qc.invalidateQueries({ queryKey: readingKeys.all });
      navigate(`/library/readings/${encodeURIComponent(r.id)}`);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!tooLong && !create.isPending) create.mutate();
  };

  return (
    <form onSubmit={submit} className="mx-auto flex max-w-3xl flex-col gap-3">
      <h2 className="text-2xl font-semibold">Add your text</h2>
      <label className="flex flex-col gap-1 text-sm">
        Title
        <input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          Topic
          <select value={topic} onChange={(e) => setTopic(e.target.value as ReadingTopic)} className={field}>
            {READING_TOPICS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Level (optional)
          <select value={cefr} onChange={(e) => setCefr(e.target.value as CefrLevel | "")} className={field}>
            <option value="">Use my reading level</option>
            {CEFR_LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Source URL (optional)
          <input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} className={field} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Licence (optional)
          <input maxLength={200} value={license} onChange={(e) => setLicense(e.target.value)} className={field} />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Text
        <textarea required rows={14} value={body} onChange={(e) => setBody(e.target.value)} className={`${field} font-serif text-base`} />
      </label>
      <p className={`text-xs ${tooLong ? "text-red-600" : "opacity-70"}`}>
        {body.length.toLocaleString("en-US")} / {MAX_READING_CHARS.toLocaleString("en-US")} characters
        {tooLong && " — the text is too long."}
      </p>
      {create.isError && <p role="alert" className="text-sm text-red-600">{create.error.message || "Could not save the text."}</p>}
      <button type="submit" disabled={tooLong || create.isPending} className="self-start rounded-md bg-accent px-4 py-2 font-medium text-white disabled:opacity-50">
        {create.isPending ? "Saving..." : "Save to library"}
      </button>
    </form>
  );
}
