import { Link, useParams } from "react-router-dom";
import type { AssessmentResults } from "@lla/shared";
import { useAssessment } from "../../api/assessment";

const ROWS: { key: keyof AssessmentResults; label: string }[] = [
  { key: "vocabulary", label: "Vocabulary" },
  { key: "grammar", label: "Grammar" },
  { key: "reading", label: "Reading" },
];

export function AssessmentResult() {
  const { id = "" } = useParams();
  const q = useAssessment(id);

  if (q.isPending) return <p className="opacity-70">Loading...</p>;
  if (q.isError) return <p role="alert">Could not load the results.</p>;
  const results = q.data.results;
  if (!results) {
    return (
      <section className="flex flex-col gap-3">
        <p>This assessment is not finished yet.</p>
        <Link to={`/assessment/${id}`} className="text-accent">Continue the assessment</Link>
      </section>
    );
  }

  return (
    <section className="mx-auto flex max-w-xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">Your results</h2>
        <p className="text-sm font-medium uppercase tracking-wide opacity-70">Indicative estimate, not a certification</p>
      </header>
      <ul className="flex flex-col gap-3">
        {ROWS.map(({ key, label }) => {
          const r = results[key];
          return (
            <li key={key} className="flex items-center justify-between rounded-lg border border-line p-4">
              <div className="flex flex-col">
                <span className="font-semibold">{label}</span>
                <span className="text-sm opacity-70">
                  {key === "vocabulary" && `About ${results.vocabulary.estimatedSize.toLocaleString("en")} words · `}
                  {r.score}/100 within the level
                </span>
              </div>
              <span className="text-3xl font-bold text-accent">{r.cefr}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-sm opacity-80">
        Listening, speaking, writing and pronunciation stay at your declared level (not assessed) until their modules arrive.
      </p>
      <div className="flex gap-4">
        <Link to="/progress" className="text-accent">Go to Progress</Link>
        <Link to="/" className="text-accent">Dashboard</Link>
      </div>
    </section>
  );
}
