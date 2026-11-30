import { Route, Routes } from "react-router-dom";
import { RequireAuth } from "./auth/RequireAuth";
import { AppShell } from "./components/AppShell";
import { Login } from "./pages/Login";

function Placeholder({ title }: { title: string }) {
  return <h2 className="text-2xl font-semibold">{title}</h2>;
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
                <Route path="/" element={<Placeholder title="Dashboard" />} />
                <Route path="/learn" element={<Placeholder title="Learn" />} />
                <Route path="/practice" element={<Placeholder title="Practice" />} />
                <Route path="/library" element={<Placeholder title="Library" />} />
                <Route path="/progress" element={<Placeholder title="Progress" />} />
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
