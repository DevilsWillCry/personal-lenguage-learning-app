import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CEFR_LEVELS, type ProgressResponse } from "@lla/shared";
import { useProgress } from "../api/progress";
import { SKILL_LABEL } from "../components/SkillLevels";

const MODULE_LABEL: Record<string, string> = {
  reviews: "Reviews", exercises: "Exercises", readings: "Readings finished", assessments: "Assessments",
};

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <h3 className="text-sm font-semibold uppercase tracking-wide opacity-70">{title}</h3>
      {children}
    </section>
  );
}

const shortDate = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

const W = 280;
const H = 72;
const PAD = 6;

/** CEFR level over time as a step line; days are placed on a real time axis. */
function SkillChart({ history, label }: { history: ProgressResponse["skills"][number]["history"]; label: string }) {
  const first = history[0]!;
  const last = history[history.length - 1]!;
  const t0 = Date.parse(first.date);
  const span = Math.max(1, Date.parse(last.date) - t0);
  const x = (d: string) => (history.length === 1 ? W - PAD : PAD + ((Date.parse(d) - t0) / span) * (W - 2 * PAD));
  const y = (cefr: string) => H - PAD - (CEFR_LEVELS.indexOf(cefr as never) / (CEFR_LEVELS.length - 1)) * (H - 2 * PAD);
  const path = history
    .map((p, i) => (i === 0 ? `M${x(p.date)},${y(p.cefr)}` : `H${x(p.date)}V${y(p.cefr)}`))
    .join("");
  const summary = history.length === 1
    ? `${label}: ${last.cefr} on ${shortDate(last.date)}`
    : `${label}: from ${first.cefr} on ${shortDate(first.date)} to ${last.cefr} on ${shortDate(last.date)}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="h-16 w-full text-accent" preserveAspectRatio="none">
      {CEFR_LEVELS.map((l) => (
        <line key={l} x1={0} x2={W} y1={y(l)} y2={y(l)} className="stroke-line" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      ))}
      <path d={path} fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      <circle cx={x(last.date)} cy={y(last.cefr)} r={3} fill="currentColor" />
    </svg>
  );
}

function Skills({ skills }: { skills: ProgressResponse["skills"] }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {skills.map((s) => {
        const last = s.history.at(-1);
        return (
          <li key={s.skill} className="flex flex-col gap-1 rounded-md border border-line p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span>{SKILL_LABEL[s.skill]}</span>
              {last && <span className="font-semibold">{last.cefr}</span>}
            </div>
            {last ? <SkillChart history={s.history} label={SKILL_LABEL[s.skill]} /> : <p className="text-sm opacity-70">No data yet.</p>}
          </li>
        );
      })}
    </ul>
  );
}

/** Horizontal bars per week; `value` null renders as "no data" rather than zero. */
function WeekBars({ rows, max, unit }: { rows: { week: string; value: number | null; note?: string }[]; max: number; unit: string }) {
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {rows.map((r) => (
        <li key={r.week} className="grid grid-cols-[4rem_1fr_auto] items-center gap-2">
          <span className="opacity-70">{shortDate(r.week)}</span>
          <span className="h-2 rounded-full bg-line" aria-hidden>
            {r.value !== null && <span className="block h-2 rounded-full bg-accent" style={{ width: `${(r.value / Math.max(1, max)) * 100}%` }} />}
          </span>
          <span className="tabular-nums">{r.value === null ? "no data" : `${r.value}${unit}`}{r.note ? ` · ${r.note}` : ""}</span>
        </li>
      ))}
    </ul>
  );
}

export function Progress() {
  const q = useProgress();
  if (q.isPending) return <p className="opacity-70">Loading...</p>;
  if (q.isError) return <p role="alert" className="text-red-600">Could not load your progress.</p>;
  const p = q.data;
  const activities = Object.entries(p.activitiesCompleted).sort((a, b) => b[1] - a[1]);
  const peakMinutes = Math.max(0, ...p.studyMinutesWeekly.map((w) => w.minutes));

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <h2 className="text-2xl font-semibold">Progress</h2>

      <Card title="Skills">
        <p className="text-xs font-medium uppercase tracking-wide opacity-70">Indicative estimate, not a certification</p>
        <Skills skills={p.skills} />
      </Card>

      <Card title="Retention by week">
        <p className="text-sm opacity-70">Share of reviews of mature cards (in review) not rated "Again".</p>
        <WeekBars
          rows={p.retentionWeekly.map((w) => ({ week: w.week, value: w.pct, note: w.reviews ? `${w.reviews} reviews` : undefined }))}
          max={100}
          unit="%"
        />
      </Card>

      <Card title="Study time by week">
        <WeekBars rows={p.studyMinutesWeekly.map((w) => ({ week: w.week, value: w.minutes }))} max={peakMinutes} unit=" min" />
      </Card>

      <Card title="Activities completed">
        <p className="text-sm opacity-70">Last {p.studyMinutesWeekly.length} weeks.</p>
        {activities.length === 0 ? (
          <p className="text-sm opacity-70">No activity yet.</p>
        ) : (
          <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            {activities.map(([module, n]) => (
              <div key={module} className="flex flex-col rounded-md border border-line px-2 py-1">
                <dt className="text-xs opacity-70">{MODULE_LABEL[module] ?? module}</dt>
                <dd className="font-semibold tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
        )}
      </Card>

      <Card title="Recurring errors">
        {p.recurringErrors.length === 0 ? (
          <p className="text-sm opacity-70">No errors recorded in the last 30 days.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {p.recurringErrors.map((e) => (
              <li key={e.tag} className="flex items-center justify-between gap-2 text-sm">
                {e.topicSlug ? (
                  <Link to={`/learn/grammar/${encodeURIComponent(e.topicSlug)}`} lang="es" className="text-accent">{e.labelEs}</Link>
                ) : (
                  <span lang="es">{e.labelEs}</span>
                )}
                <span className="shrink-0 tabular-nums opacity-70">{e.count}×</span>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card title="Assessments">
        {p.assessments.length === 0 ? (
          <p className="text-sm opacity-70">No assessments yet.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {p.assessments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>{new Date(a.startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                {a.results ? (
                  <Link to={`/assessment/${encodeURIComponent(a.id)}/result`} className="text-accent">
                    Vocabulary {a.results.vocabulary?.cefr ?? "–"} · Grammar {a.results.grammar?.cefr ?? "–"} · Reading {a.results.reading?.cefr ?? "–"}
                  </Link>
                ) : (
                  <Link to={`/assessment/${encodeURIComponent(a.id)}`} className="text-accent">Unfinished: continue</Link>
                )}
              </li>
            ))}
          </ul>
        )}
        <Link to="/assessment" className="self-start rounded-md border border-accent px-3 py-2 text-sm font-medium text-accent">
          Retake assessment
        </Link>
      </Card>
    </div>
  );
}
