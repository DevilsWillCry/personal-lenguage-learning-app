import { Route, Routes } from "react-router-dom";
import { RequireAuth } from "./auth/RequireAuth";
import { AppShell } from "./components/AppShell";
import { Link } from "react-router-dom";
import { Dashboard } from "./pages/Dashboard";
import { Login } from "./pages/Login";
import { AssessmentIntro } from "./pages/assessment/AssessmentIntro";
import { AssessmentResult } from "./pages/assessment/AssessmentResult";
import { AssessmentRun } from "./pages/assessment/AssessmentRun";
import { AddText } from "./pages/library/AddText";
import { Library } from "./pages/library/Library";
import { PostReading } from "./pages/library/PostReading";
import { Reader } from "./pages/library/Reader";
import { Compare } from "./pages/learn/Compare";
import { CompareIndex } from "./pages/learn/CompareIndex";
import { GrammarIndex } from "./pages/learn/GrammarIndex";
import { GrammarTopic } from "./pages/learn/GrammarTopic";
import { ReviewSession } from "./pages/practice/ReviewSession";
import { VocabCard } from "./pages/vocab/VocabCard";
import { VocabEditor } from "./pages/vocab/VocabEditor";
import { VocabList } from "./pages/vocab/VocabList";

function Placeholder({ title }: { title: string }) {
  return <h2 className="text-2xl font-semibold">{title}</h2>;
}

function Practice() {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-2xl font-semibold">Practice</h2>
      <Link to="/practice/reviews" className="text-accent">Reviews</Link>
    </section>
  );
}

/** Placeholder until Progress is built; it offers the placement assessment. */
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
                <Route path="/" element={<Dashboard />} />
                <Route path="/learn" element={<GrammarIndex />} />
                <Route path="/learn/grammar/:slug" element={<GrammarTopic />} />
                <Route path="/learn/compare" element={<CompareIndex />} />
                <Route path="/learn/compare/:slug" element={<Compare />} />
                <Route path="/practice" element={<Practice />} />
                <Route path="/practice/reviews" element={<ReviewSession />} />
                <Route path="/library" element={<Library />} />
                <Route path="/library/add" element={<AddText />} />
                <Route path="/library/readings/:id" element={<Reader />} />
                <Route path="/library/readings/:id/activities" element={<PostReading />} />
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
