import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { lemmaKey, type SaveFromContextInput, type VocabItem } from "@lla/shared";
import { Link } from "react-router-dom";
import { api, ApiError } from "../api/client";
import { fetchDictionary, vocabKeys } from "../api/vocab";
import { AudioButton } from "./AudioButton";

export type WordSource = { type: SaveFromContextInput["sourceType"]; id?: string; offset?: number };
type Props = { term: string; sentence: string; source: WordSource; onSaved?: () => void };

/** Shows the user's own card for a word, or the dictionary entry if unsaved, with a Save button. */
export function WordPanel({ term, sentence, source, onSaved }: Props) {
  const qc = useQueryClient();
  const lemma = lemmaKey(term);

  const own = useQuery({
    queryKey: ["vocab", "own", lemma],
    queryFn: async () => {
      try {
        return await api<VocabItem>(`/api/vocab/by-lemma/${encodeURIComponent(lemma)}`);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
  });
  const dict = useQuery({
    queryKey: ["dictionary", lemma],
    queryFn: () => fetchDictionary(lemma),
    enabled: own.isSuccess && own.data === null,
    retry: false,
    staleTime: 10 * 60_000,
  });

  const save = useMutation({
    mutationFn: () =>
      api<{ item: VocabItem; created: boolean }>("/api/vocab/save-from-context", {
        method: "POST",
        body: JSON.stringify({ term, sentence, sourceType: source.type, sourceId: source.id, sourceOffset: source.offset }),
      }),
    onSuccess: () => {
      onSaved?.();
      return qc.invalidateQueries({ queryKey: vocabKeys.all }).then(() => qc.invalidateQueries({ queryKey: ["vocab", "own", lemma] }));
    },
  });

  const item = own.data;
  const entry = dict.data;
  const ipa = item?.ipa ?? entry?.ipa;
  const audioUrl = item?.audioUrl ?? entry?.audioUrl;

  return (
    <aside aria-label={`Word: ${term}`} className="flex flex-col gap-3 rounded-md border border-line p-3">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-lg font-semibold">{term}</h3>
        {ipa && <span className="text-sm opacity-70">{ipa}</span>}
        <AudioButton term={term} audioUrl={audioUrl} />
      </header>

      {own.isLoading && <p>Loading...</p>}
      {item && (
        <>
          <p className="text-xs capitalize opacity-70">In your dictionary · {item.status}</p>
          <ul className="list-disc pl-5 text-sm">
            {item.senses.map((s) => (
              <li key={s.id}>{s.definitionEn}{s.translationEs && ` (${s.translationEs})`}</li>
            ))}
          </ul>
          <Link to={`/library/vocab/${item.id}`} className="text-sm text-accent">Open card</Link>
        </>
      )}
      {own.data === null && dict.isLoading && <p>Looking up...</p>}
      {own.data === null && entry && (
        <ul className="list-disc pl-5 text-sm">
          {entry.senses.slice(0, 4).map((s, i) => (
            <li key={i}>{s.pos && <em className="mr-1">{s.pos}</em>}{s.definitionEn}</li>
          ))}
        </ul>
      )}
      {own.data === null && dict.isSuccess && !entry && <p className="text-sm opacity-70">No dictionary entry found.</p>}
      {dict.isError && <p className="text-sm opacity-70">Dictionary unavailable.</p>}

      <button
        type="button"
        disabled={save.isPending}
        onClick={() => save.mutate()}
        className="self-start rounded-md bg-accent px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {item ? "Save this sentence" : "Save"}
      </button>
      {save.isSuccess && (
        <p role="status" className="text-sm">{save.data.created ? "Saved to your dictionary." : "Example added to your existing card."}</p>
      )}
      {save.isError && <p role="alert" className="text-sm text-red-600">Could not save.</p>}
    </aside>
  );
}
