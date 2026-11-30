import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CEFR_LEVELS, ITEM_KINDS, type DictionaryEntry, type VocabItem } from "@lla/shared";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "../../api/client";
import { fetchDictionary, useVocabItem, vocabKeys } from "../../api/vocab";

type SenseRow = { id?: string; definitionEn: string; translationEs: string; usageContext: string; register: "formal" | "neutral" | "informal" };
type ExampleRow = { id?: string; sentenceEn: string; translationEs: string; contextLabel: string };
type RelationRow = { relation: "synonym" | "antonym" | "related" | "variation"; term: string };
type MistakeRow = { wrong: string; right: string; explanation: string };

const field = "rounded-md border border-line bg-transparent px-3 py-2";
const small = "rounded-md border border-line px-2 py-1 text-sm";
const blank = (v: string) => (v.trim() === "" ? undefined : v.trim());

function Group({ title, onAdd, addLabel, children }: { title: string; onAdd: () => void; addLabel: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3 rounded-md border border-line p-3">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      {children}
      <button type="button" onClick={onAdd} className={`${small} self-start`}>{addLabel}</button>
    </fieldset>
  );
}

function update<T>(rows: T[], i: number, patch: Partial<T>): T[] {
  return rows.map((r, j) => (j === i ? { ...r, ...patch } : r));
}

export function VocabEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const existing = useVocabItem(id);

  const [term, setTerm] = useState("");
  const [kind, setKind] = useState<(typeof ITEM_KINDS)[number]>("word");
  const [pos, setPos] = useState("");
  const [ipa, setIpa] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [cefr, setCefr] = useState("");
  const [notes, setNotes] = useState("");
  const [origin, setOrigin] = useState<"manual" | "dictionary">("manual");
  const [senses, setSenses] = useState<SenseRow[]>([]);
  const [examples, setExamples] = useState<ExampleRow[]>([]);
  const [relations, setRelations] = useState<RelationRow[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const it: VocabItem | undefined = existing.data;
    if (!it) return;
    setTerm(it.term); setKind(it.kind); setPos(it.pos ?? ""); setIpa(it.ipa ?? ""); setAudioUrl(it.audioUrl ?? "");
    setCefr(it.cefr ?? ""); setNotes(it.notes ?? "");
    setOrigin(it.origin === "dictionary" ? "dictionary" : "manual");
    setSenses(it.senses.map((s) => ({ id: s.id, definitionEn: s.definitionEn ?? "", translationEs: s.translationEs ?? "", usageContext: s.usageContext ?? "", register: s.register })));
    setExamples(it.examples.map((x) => ({ id: x.id, sentenceEn: x.sentenceEn, translationEs: x.translationEs ?? "", contextLabel: x.contextLabel ?? "" })));
    setRelations(it.relations.map((r) => ({ relation: r.relation, term: r.term })));
    setMistakes(it.mistakes.map((m) => ({ wrong: m.wrong, right: m.right, explanation: m.explanation ?? "" })));
  }, [existing.data]);

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        term: term.trim(), kind, pos: blank(pos), ipa: blank(ipa), audioUrl: blank(audioUrl), cefr: cefr || undefined,
        notes: blank(notes), origin,
        senses: senses
          .filter((s) => s.definitionEn.trim() || s.translationEs.trim() || s.usageContext.trim())
          .map((s) => ({ id: s.id, definitionEn: blank(s.definitionEn), translationEs: blank(s.translationEs), usageContext: blank(s.usageContext), register: s.register })),
        examples: examples.filter((x) => x.sentenceEn.trim())
          .map((x) => ({ id: x.id, sentenceEn: x.sentenceEn.trim(), translationEs: blank(x.translationEs), contextLabel: blank(x.contextLabel) })),
        relations: relations.filter((r) => r.term.trim()).map((r) => ({ relation: r.relation, term: r.term.trim() })),
        mistakes: mistakes.filter((m) => m.wrong.trim() && m.right.trim())
          .map((m) => ({ wrong: m.wrong.trim(), right: m.right.trim(), explanation: blank(m.explanation) })),
      };
      return id
        ? api<VocabItem>(`/api/vocab/${id}`, { method: "PUT", body: JSON.stringify(payload) })
        : api<VocabItem>("/api/vocab", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: async (saved) => {
      await qc.invalidateQueries({ queryKey: vocabKeys.all });
      navigate(`/library/vocab/${saved.id}`);
    },
  });

  const autofill = useMutation({
    mutationFn: () => fetchDictionary(term.trim().toLowerCase()),
    onSuccess: (entry: DictionaryEntry | null) => {
      if (!entry) { setMessage("Word not found in the dictionary."); return; }
      setMessage(null);
      setOrigin("dictionary");
      if (entry.ipa && !ipa) setIpa(entry.ipa);
      if (entry.audioUrl && !audioUrl) setAudioUrl(entry.audioUrl);
      if (entry.senses[0]?.pos && !pos) setPos(entry.senses[0].pos);
      setSenses((cur) => [
        ...cur,
        ...entry.senses
          .filter((s) => !cur.some((c) => c.definitionEn === s.definitionEn))
          .map((s): SenseRow => ({ definitionEn: s.definitionEn, translationEs: "", usageContext: s.pos, register: "neutral" })),
      ]);
      setRelations((cur) => {
        const fresh = [
          ...entry.synonyms.map((t): RelationRow => ({ relation: "synonym", term: t })),
          ...entry.antonyms.map((t): RelationRow => ({ relation: "antonym", term: t })),
        ].filter((r) => !cur.some((c) => c.relation === r.relation && c.term === r.term));
        return [...cur, ...fresh];
      });
    },
    onError: () => setMessage("Dictionary lookup failed. Try again later."),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  if (id && existing.isLoading) return <p>Loading...</p>;
  const error = save.error instanceof ApiError ? save.error.message : save.isError ? "Could not save." : null;

  return (
    <form onSubmit={onSubmit} className="mx-auto flex max-w-3xl flex-col gap-4">
      <Link to="/library/vocab" className="text-sm text-accent">Back to list</Link>
      <h2 className="text-2xl font-semibold">{id ? "Edit word" : "New word"}</h2>

      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Term
          <input className={field} required value={term} onChange={(e) => setTerm(e.target.value)} />
        </label>
        <button
          type="button"
          disabled={!term.trim() || autofill.isPending}
          onClick={() => autofill.mutate()}
          className="self-end rounded-md border border-line px-3 py-2 text-sm disabled:opacity-50"
        >
          Autofill from dictionary
        </button>
      </div>
      {message && <p role="status" className="text-sm">{message}</p>}

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm">Kind
          <select className={field} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            {ITEM_KINDS.map((k) => <option key={k} value={k}>{k.replace("_", " ")}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">CEFR level
          <select className={field} value={cefr} onChange={(e) => setCefr(e.target.value)}>
            <option value="">Not set</option>
            {CEFR_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">Part of speech
          <input className={field} value={pos} onChange={(e) => setPos(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-sm">IPA
          <input className={field} value={ipa} onChange={(e) => setIpa(e.target.value)} />
        </label>
        <label className="col-span-2 flex flex-col gap-1 text-sm">Audio URL
          <input className={field} type="url" value={audioUrl} onChange={(e) => setAudioUrl(e.target.value)} />
        </label>
      </div>

      <Group title="Meanings" addLabel="Add sense" onAdd={() => setSenses([...senses, { definitionEn: "", translationEs: "", usageContext: "", register: "neutral" }])}>
        {senses.map((s, i) => (
          <div key={s.id ?? i} className="grid grid-cols-1 gap-2 border-b border-line pb-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">Definition (EN) {i + 1}
              <input className={field} value={s.definitionEn} onChange={(e) => setSenses(update(senses, i, { definitionEn: e.target.value }))} />
            </label>
            <label className="flex flex-col gap-1 text-sm">Translation (ES) {i + 1}
              <input className={field} value={s.translationEs} onChange={(e) => setSenses(update(senses, i, { translationEs: e.target.value }))} />
            </label>
            <label className="flex flex-col gap-1 text-sm">Usage context {i + 1}
              <input className={field} value={s.usageContext} onChange={(e) => setSenses(update(senses, i, { usageContext: e.target.value }))} />
            </label>
            <label className="flex flex-col gap-1 text-sm">Register {i + 1}
              <select className={field} value={s.register} onChange={(e) => setSenses(update(senses, i, { register: e.target.value as SenseRow["register"] }))}>
                <option value="formal">formal</option><option value="neutral">neutral</option><option value="informal">informal</option>
              </select>
            </label>
            <button type="button" className={`${small} self-start`} onClick={() => setSenses(senses.filter((_, j) => j !== i))}>Remove sense {i + 1}</button>
          </div>
        ))}
      </Group>

      <Group title="Examples" addLabel="Add example" onAdd={() => setExamples([...examples, { sentenceEn: "", translationEs: "", contextLabel: "" }])}>
        {examples.map((x, i) => (
          <div key={x.id ?? i} className="grid grid-cols-1 gap-2 border-b border-line pb-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm sm:col-span-2">Sentence (EN) {i + 1}
              <input className={field} value={x.sentenceEn} onChange={(e) => setExamples(update(examples, i, { sentenceEn: e.target.value }))} />
            </label>
            <label className="flex flex-col gap-1 text-sm">Example translation (ES) {i + 1}
              <input className={field} value={x.translationEs} onChange={(e) => setExamples(update(examples, i, { translationEs: e.target.value }))} />
            </label>
            <label className="flex flex-col gap-1 text-sm">Context label {i + 1}
              <input className={field} value={x.contextLabel} onChange={(e) => setExamples(update(examples, i, { contextLabel: e.target.value }))} />
            </label>
            <button type="button" className={`${small} self-start`} onClick={() => setExamples(examples.filter((_, j) => j !== i))}>Remove example {i + 1}</button>
          </div>
        ))}
      </Group>

      <Group title="Synonyms, antonyms, related, variations" addLabel="Add relation" onAdd={() => setRelations([...relations, { relation: "synonym", term: "" }])}>
        {relations.map((r, i) => (
          <div key={i} className="flex gap-2">
            <select aria-label={`Relation type ${i + 1}`} className={field} value={r.relation} onChange={(e) => setRelations(update(relations, i, { relation: e.target.value as RelationRow["relation"] }))}>
              <option value="synonym">synonym</option><option value="antonym">antonym</option>
              <option value="related">related</option><option value="variation">variation</option>
            </select>
            <input aria-label={`Relation term ${i + 1}`} className={`${field} flex-1`} value={r.term} onChange={(e) => setRelations(update(relations, i, { term: e.target.value }))} />
            <button type="button" className={small} aria-label={`Remove relation ${i + 1}`} onClick={() => setRelations(relations.filter((_, j) => j !== i))}>Remove</button>
          </div>
        ))}
      </Group>

      <Group title="Common mistakes" addLabel="Add mistake" onAdd={() => setMistakes([...mistakes, { wrong: "", right: "", explanation: "" }])}>
        {mistakes.map((m, i) => (
          <div key={i} className="grid grid-cols-1 gap-2 border-b border-line pb-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">Wrong {i + 1}
              <input className={field} value={m.wrong} onChange={(e) => setMistakes(update(mistakes, i, { wrong: e.target.value }))} />
            </label>
            <label className="flex flex-col gap-1 text-sm">Right {i + 1}
              <input className={field} value={m.right} onChange={(e) => setMistakes(update(mistakes, i, { right: e.target.value }))} />
            </label>
            <label className="flex flex-col gap-1 text-sm sm:col-span-2">Explanation {i + 1}
              <input className={field} value={m.explanation} onChange={(e) => setMistakes(update(mistakes, i, { explanation: e.target.value }))} />
            </label>
            <button type="button" className={`${small} self-start`} onClick={() => setMistakes(mistakes.filter((_, j) => j !== i))}>Remove mistake {i + 1}</button>
          </div>
        ))}
      </Group>

      <label className="flex flex-col gap-1 text-sm">Notes
        <textarea className={field} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={save.isPending || !term.trim()} className="rounded-md bg-accent px-3 py-2 font-medium text-white disabled:opacity-50">
        Save
      </button>
    </form>
  );
}
