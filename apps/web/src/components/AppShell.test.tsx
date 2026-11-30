import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppShell } from "./AppShell";

function renderShell() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AppShell>
          <p>content</p>
        </AppShell>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const LABELS = ["Dashboard", "Learn", "Practice", "Library", "AI Tutor", "Progress", "Settings"];

describe("AppShell", () => {
  it("renders the 7 navigation links", () => {
    renderShell();
    for (const label of LABELS) {
      expect(screen.getAllByText(label, { exact: false }).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByRole("link", { name: "Dashboard" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /Settings/ }).length).toBeGreaterThan(0);
  });

  it("marks AI Tutor as disabled with a Phase 2 note", () => {
    renderShell();
    const tutor = screen.getAllByText("AI Tutor")[0]!.closest("[aria-disabled]");
    expect(tutor).toHaveAttribute("aria-disabled", "true");
    expect(screen.getAllByText("Phase 2").length).toBeGreaterThan(0);
  });

  it("renders children", () => {
    renderShell();
    expect(screen.getByText("content")).toBeInTheDocument();
  });
});
