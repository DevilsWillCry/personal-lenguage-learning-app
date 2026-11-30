import { Route, Routes } from "react-router-dom";
import { RequireAuth } from "./auth/RequireAuth";
import { AppShell } from "./components/AppShell";
import { Link } from "react-router-dom";
import { Login } from "./pages/Login";
import { AssessmentIntro } from "./pages/assessment/AssessmentIntro";
import { AssessmentResult } from "./pages/assessment/AssessmentResult";
import { AssessmentRun } from "./pages/assessment/AssessmentRun";
import { ReviewSession } from "./pages/practice/ReviewSession";
import { VocabCard } from "./pages/vocab/VocabCard";
import { VocabEditor } from "./pages/vocab/VocabEditor";
import { VocabList } from "./pages/vocab/VocabList";

function Placeholder({ title }: { title: string }) {
  return <h2 className="text-2xl font-semibold">{title}</h2>;
}

function Library() {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl font-semibold">Library</h2>
      <Link to="/library/vocab" className="text-accent">Personal dictionary</Link>
    </section>
  );
}

function Practice() {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl font-semibold">Practice</h2>
      <Link to="/practice/reviews" className="text-accent">Reviews</Link>
    </section>
  );
}

/** Placeholders until Task 13 builds Dashboard and Progress; both offer the placement assessment. */
function OffersAssessment({ title }: { title: string }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <Link to="/assessment" className="text-accent">Take the placement assessment</Link>
    </section>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <RequireAuth>
            <AppShell>
              <Routes>
                <Route path="/" element={<OffersAssessment title="Dashboard" />} />
                <Route path="/learn" element={<Placeholder title="Learn" />} />
                <Route path="/practice" element={<Practice />} />
                <Route path="/practice/reviews" element={<ReviewSession />} />
                <Route path="/library" element={<Library />} />
                <Route path="/library/vocab" element={<VocabList />} />
                <Route path="/library/vocab/new" element={<VocabEditor />} />
                <Route path="/library/vocab/:id" element={<VocabCard />} />
                <Route path="/library/vocab/:id/edit" element={<VocabEditor />} />
                <Route path="/progress" element={<OffersAssessment title="Progress" />} />
                <Route path="/assessment" element={<AssessmentIntro />} />
                <Route path="/assessment/:id" element={<AssessmentRun />} />
                <Route path="/assessment/:id/result" element={<AssessmentResult />} />
                <Route path="/settings" element={<Placeholder title="Settings" />} />
                <Route path="*" element={<Placeholder title="Not found" />} />
              </Routes>
            </AppShell>
          </RequireAuth>
        }
      />
    </Routes>
  );
}
