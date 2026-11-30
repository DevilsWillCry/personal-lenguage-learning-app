import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ITEM_STATUSES, PLAN_MINUTES, type DashboardResponse, type PlanMinutes } from "@lla/shared";
import { useDashboard, useFinishSession, useStartSession } from "../api/dashboard";
import { PlanBlocks } from "../components/PlanBlocks";
import { SessionFinishDialog } from "../components/SessionFinishDialog";
import { SkillLevels } from "../components/SkillLevels";

const STATUS_LABEL: Record<(typeof ITEM_STATUSES)[number], string> = {
  new: "New", learning: "Learning", consolidating: "Consolidating", learned: "Learned", mastered: "Mastered", forgotten: "Forgotten",
};

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3 rounded-lg border border-line p-4">
      <h3 className="text-sm font-semibold uppercase tracking-wide opacity-70">{title}</h3>
      {children}
    </section>
  );
}

const weekday = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });

function Weekly({ weekly, total }: { weekly: DashboardResponse["weekly"]; total: number }) {
  const peak = Math.max(1, ...weekly.map((d) => d.minutes));
  return (
    <div className="flex flex-col gap-3">
      <p><span className="text-2xl font-semibold tabular-nums">{total}</span> min studied in the last 7 days</p>
      <ul className="flex flex-col gap-1 text-sm">
        {weekly.map((d) => (
          <li key={d.date} className="grid grid-cols-[3rem_1fr_auto] items-center gap-2">
            <span className="opacity-70">{weekday(d.date)}</span>
            <span className="h-2 rounded-full bg-line" aria-hidden>
              <span className="block h-2 rounded-full bg-accent" style={{ width: `${(d.minutes / peak) * 100}%` }} />
            </span>
            <span className="tabular-nums">{d.minutes} min · {d.reviews} reviews</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Dashboard() {
  const [minutes, setMinutes] = useState<PlanMinutes>(25);
  const [finishing, setFinishing] = useState(false);
  const q = useDashboard(minutes);
  const start = useStartSession();
  const finish = useFinishSession();

  if (q.isPending) return <p className="opacity-70">Loading...</p>;
  if (q.isError) return <p role="alert" className="text-red-600">Could not load the dashboard.</p>;
  const d = q.data;
  const active = d.activeSession;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <h2 className="text-2xl font-semibold">Dashboard</h2>

      <Card title="Level">
        <p className="flex items-baseline gap-2">
          <span className="text-3xl font-semibold">{d.overall.cefr}</span>
          <span className="text-sm opacity-70">{d.overall.assessed ? "overall" : "declared, not assessed yet"}</span>
        </p>
        <p className="text-xs font-medium uppercase tracking-wide opacity-70">{d.overall.label}</p>
        {!d.hasAssessment && (
          <Link to="/assessment" className="self-start rounded-md bg-accent px-3 py-2 text-sm font-medium text-white">
            Take the placement assessment
          </Link>
        )}
        <SkillLevels skills={d.skills} />
      </Card>

      <Card title="Today's plan">
        <div role="group" aria-label="Available time" className="grid grid-cols-4 gap-2">
          {PLAN_MINUTES.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={minutes === m}
              onClick={() => setMinutes(m)}
              className={`rounded-md border py-2 text-sm ${minutes === m ? "border-accent bg-accent text-white" : "border-line"}`}
            >
              {m} min
            </button>
          ))}
        </div>
        <PlanBlocks plan={d.plan} />
        {active ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              Session in progress since {new Date(active.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
            <button type="button" onClick={() => setFinishing(true)} className="rounded-md border border-accent px-3 py-2 text-sm font-medium text-accent">
              Finish session
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={start.isPending || q.isPlaceholderData}
            onClick={() => start.mutate({ plannedMinutes: minutes, plan: d.plan })}
            className="self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Start
          </button>
        )}
        {start.isError && <p role="alert" className="text-sm text-red-600">Could not start the session.</p>}
      </Card>

      <Card title="Goal">
        <p>
          Target level <span className="font-semibold">{d.goal.targetLevel}</span> · {d.goal.dailyMinutes} min a day
        </p>
        {d.goal.professionalGoal && <p className="text-sm opacity-80">{d.goal.professionalGoal}</p>}
      </Card>

      <Card title="This week">
        <Weekly weekly={d.weekly} total={d.studyMinutesWeek} />
      </Card>

      <Card title="Vocabulary">
        <p><span className="text-2xl font-semibold tabular-nums">{d.dueToday}</span> reviews due today</p>
        <dl className="grid grid-cols-3 gap-2 text-sm sm:grid-cols-6">
          {ITEM_STATUSES.map((s) => (
            <div key={s} className="flex flex-col rounded-md border border-line px-2 py-1">
              <dt className="text-xs opacity-70">{STATUS_LABEL[s]}</dt>
              <dd className="font-semibold tabular-nums">{d.vocabStats[s]}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card title="Recurring errors">
        {d.recurringErrors.length === 0 ? (
          <p className="text-sm opacity-70">No errors recorded in the last 30 days.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {d.recurringErrors.map((e) => (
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

      {finishing && active && (
        <SessionFinishDialog
          busy={finish.isPending}
          error={finish.isError ? "Could not finish the session." : null}
          onCancel={() => setFinishing(false)}
          onSubmit={(perceivedDifficulty) =>
            finish.mutate({ id: active.id, perceivedDifficulty }, { onSuccess: () => setFinishing(false) })}
        />
      )}
    </div>
  );
}
