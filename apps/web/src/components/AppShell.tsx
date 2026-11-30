import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useAiCapabilities } from "../api/client";
import { currentTheme, setTheme, type Theme } from "../theme";

type NavItem = { label: string; to: string; phase2?: boolean };

const NAV: NavItem[] = [
  { label: "Dashboard", to: "/" },
  { label: "Learn", to: "/learn" },
  { label: "Practice", to: "/practice" },
  { label: "Library", to: "/library" },
  { label: "AI Tutor", to: "/tutor", phase2: true },
  { label: "Progress", to: "/progress" },
  { label: "Settings", to: "/settings" },
];

function NavEntry({ item, bottom }: { item: NavItem; bottom: boolean }) {
  const layout = bottom
    ? "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px]"
    : "flex items-center justify-between rounded-md px-3 py-2 text-sm";

  if (item.phase2) {
    return (
      <span aria-disabled="true" className={`${layout} cursor-not-allowed opacity-50`}>
        <span>{item.label}</span>
        <span className="text-[10px] uppercase tracking-wide">Phase 2</span>
      </span>
    );
  }
  return (
    <NavLink
      to={item.to}
      end={item.to === "/"}
      className={({ isActive }) =>
        `${layout} ${isActive ? "font-semibold text-accent" : "hover:text-accent"}`
      }
    >
      {item.label}
    </NavLink>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(currentTheme);
  // Prefetch capabilities so feature gating is ready for later phases.
  useAiCapabilities();

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setThemeState(next);
  };

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-line p-3 md:flex">
        <h1 className="mb-4 px-3 text-lg font-bold text-accent">Language Learning</h1>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {NAV.map((item) => (
            <NavEntry key={item.to} item={item} bottom={false} />
          ))}
        </nav>
        <button
          type="button"
          onClick={toggle}
          className="mt-auto rounded-md border border-line px-3 py-2 text-sm"
        >
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </aside>

      <main className="flex-1 p-4 pb-20 md:p-8 md:pb-8">{children}</main>

      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 flex border-t border-line bg-surface md:hidden"
      >
        {NAV.map((item) => (
          <NavEntry key={item.to} item={item} bottom />
        ))}
      </nav>
    </div>
  );
}
