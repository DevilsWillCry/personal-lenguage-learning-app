import { useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { CEFR_LEVELS, type CefrLevel, type ExportFile, type SettingsResponse } from "@lla/shared";
import {
  exportAll, exportFileName, importFile, logout, parseExportFile, useSaveSettings, useSettings,
} from "../api/progress";
import { currentTheme, setTheme, type Theme } from "../theme";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <h3 className="text-sm font-semibold uppercase tracking-wide opacity-70">{title}</h3>
      {children}
    </section>
  );
}

const input = "w-full rounded-md border border-line bg-surface px-3 py-2";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs opacity-70">{hint}</span>}
    </label>
  );
}

function timeZones(current: string): string[] {
  try {
    const all = Intl.supportedValuesOf("timeZone");
    return all.includes(current) ? all : [current, ...all];
  } catch {
    return [current];
  }
}

function ProfileForm({ settings }: { settings: SettingsResponse }) {
  const save = useSaveSettings();
  const [form, setForm] = useState({
    declaredLevel: settings.declaredLevel,
    targetLevel: settings.targetLevel,
    professionalGoal: settings.professionalGoal ?? "",
    dailyMinutes: String(settings.dailyMinutes),
    timezone: settings.timezone,
    requestRetention: String(settings.requestRetention),
    newCardsPerDay: String(settings.newCardsPerDay),
  });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate({
      declaredLevel: form.declaredLevel,
      targetLevel: form.targetLevel,
      professionalGoal: form.professionalGoal.trim() || null,
      dailyMinutes: Number(form.dailyMinutes),
      timezone: form.timezone,
      requestRetention: Number(form.requestRetention),
      newCardsPerDay: Number(form.newCardsPerDay),
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Card title="Profile">
        <p className="text-sm opacity-70">Native language: {settings.nativeLanguage} · Learning: {settings.targetLanguage}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Declared level">
            <select className={input} value={form.declaredLevel} onChange={(e) => setForm((f) => ({ ...f, declaredLevel: e.target.value as CefrLevel }))}>
              {CEFR_LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Target level">
            <select className={input} value={form.targetLevel} onChange={(e) => setForm((f) => ({ ...f, targetLevel: e.target.value as CefrLevel }))}>
              {CEFR_LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Daily minutes">
            <input className={input} type="number" min={5} max={240} required value={form.dailyMinutes} onChange={set("dailyMinutes")} />
          </Field>
          <Field label="Time zone" hint="Days, weeks and due reviews follow this zone.">
            <select className={input} value={form.timezone} onChange={set("timezone")}>
              {timeZones(settings.timezone).map((z) => <option key={z}>{z}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Professional goal">
          <textarea className={input} rows={2} maxLength={500} value={form.professionalGoal} onChange={set("professionalGoal")} />
        </Field>
      </Card>

      <Card title="Reviews">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Target retention" hint="0.80–0.97. Higher means more reviews.">
            <input className={input} type="number" min={0.8} max={0.97} step={0.01} required value={form.requestRetention} onChange={set("requestRetention")} />
          </Field>
          <Field label="New cards per day" hint="0–50.">
            <input className={input} type="number" min={0} max={50} step={1} required value={form.newCardsPerDay} onChange={set("newCardsPerDay")} />
          </Field>
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={save.isPending} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          Save settings
        </button>
        {save.isSuccess && <p role="status" className="text-sm">Saved.</p>}
        {save.isError && <p role="alert" className="text-sm text-red-600">Could not save: {save.error.message}</p>}
      </div>
    </form>
  );
}

function ThemePicker() {
  const [theme, setThemeState] = useState<Theme>(currentTheme);
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-2">
      {(["light", "dark"] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={theme === t}
          onClick={() => { setTheme(t); setThemeState(t); }}
          className={`rounded-md border py-2 text-sm ${theme === t ? "border-accent bg-accent text-white" : "border-line"}`}
        >
          {t === "light" ? "Light" : "Dark"}
        </button>
      ))}
    </div>
  );
}

function download(file: ExportFile) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = exportFileName(new Date());
  a.click();
  // Revoking right away can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** FileReader rather than `Blob.text()`, which some environments (jsdom) lack. */
function readText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsText(file);
  });
}

function DataSection() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "status" | "alert"; text: string } | null>(null);
  const [pending, setPending] = useState<{ name: string; file: ExportFile } | null>(null);

  const run = async (label: string, job: (progress: (table: string) => void) => Promise<string>) => {
    setMessage(null);
    setBusy(label);
    try {
      setMessage({ kind: "status", text: await job((t) => setBusy(`${label} ${t}...`)) });
    } catch (err) {
      setMessage({ kind: "alert", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(null);
    }
  };

  const onExport = () => run("Exporting", async (progress) => {
    const file = await exportAll(progress);
    download(file);
    const rows = Object.values(file.tables).reduce((a, r) => a + r.length, 0);
    return `Exported ${rows} rows.`;
  });

  const onPick = async (f: File | undefined) => {
    setMessage(null);
    setPending(null);
    if (!f) return;
    try {
      setPending({ name: f.name, file: parseExportFile(await readText(f)) });
    } catch (err) {
      setMessage({ kind: "alert", text: err instanceof Error ? err.message : String(err) });
    }
  };

  const onConfirmImport = (file: ExportFile) => {
    setPending(null);
    void run("Importing", async (progress) => {
      const { imported, skipped } = await importFile(file, progress);
      await qc.invalidateQueries();
      return `Imported ${imported} rows${skipped ? `, skipped ${skipped}` : ""}.`;
    });
  };

  const pendingRows = pending ? Object.values(pending.file.tables).reduce((a, r) => a + r.length, 0) : 0;

  return (
    <Card title="Your data">
      <p className="text-sm opacity-70">
        The export holds everything you created (vocabulary, reviews, progress, your texts). Built-in lessons and readings are not included.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy !== null} onClick={onExport} className="rounded-md border border-accent px-3 py-2 text-sm font-medium text-accent disabled:opacity-50">
          Export data
        </button>
        <label className={`rounded-md border border-line px-3 py-2 text-sm font-medium ${busy ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
          Import data
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            disabled={busy !== null}
            onChange={(e) => { void onPick(e.target.files?.[0]); e.target.value = ""; }}
          />
        </label>
      </div>
      {pending && (
        <div role="alertdialog" aria-labelledby="import-confirm-title" className="flex flex-col gap-2 rounded-md border border-red-600 p-3 text-sm">
          <p id="import-confirm-title" className="font-semibold">Overwrite your data?</p>
          <p>
            Importing {pending.name} ({pendingRows} rows, exported {new Date(pending.file.exportedAt).toLocaleString()}) overwrites
            every entry with the same id and replaces your profile settings. Entries that are not in the file are kept. Rows that
            clash with a different existing entry, or that point at missing content, are skipped. This cannot be undone.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => onConfirmImport(pending.file)} className="rounded-md bg-red-600 px-3 py-2 font-medium text-white">
              Overwrite and import
            </button>
            <button type="button" onClick={() => setPending(null)} className="rounded-md border border-line px-3 py-2">Cancel</button>
          </div>
        </div>
      )}
      {busy && <p role="status" className="text-sm">{busy}</p>}
      {message && (
        <p role={message.kind} className={`text-sm ${message.kind === "alert" ? "text-red-600" : ""}`}>{message.text}</p>
      )}
    </Card>
  );
}

export function Settings() {
  const q = useSettings();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const onLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      qc.clear();
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <h2 className="text-2xl font-semibold">Settings</h2>
      {q.isPending && <p className="opacity-70">Loading...</p>}
      {q.isError && <p role="alert" className="text-red-600">Could not load your settings.</p>}
      {q.isSuccess && <ProfileForm key={JSON.stringify(q.data)} settings={q.data} />}

      <Card title="Appearance">
        <ThemePicker />
      </Card>

      <DataSection />

      <button
        type="button"
        disabled={loggingOut}
        onClick={() => void onLogout()}
        className="self-start rounded-md border border-line px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        Log out
      </button>
    </div>
  );
}
