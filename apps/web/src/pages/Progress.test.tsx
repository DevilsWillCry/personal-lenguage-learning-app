import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import type { ProgressResponse } from "@lla/shared";
import { Progress } from "./Progress";

afterEach(() => vi.restoreAllMocks());

const data: ProgressResponse = {
  skills: [
    { skill: "grammar", history: [{ date: "2026-10-01", cefr: "A2", score: 40 }, { date: "2026-11-30", cefr: "B1", score: 50 }] },
    { skill: "reading", history: [] },
  ],
  retentionWeekly: [{ week: "2026-11-16", pct: null, reviews: 0 }, { week: "2026-11-23", pct: 75, reviews: 4 }],
  recurringErrors: [],
  studyMinutesWeekly: [{ week: "2026-11-16", minutes: 0 }, { week: "2026-11-23", minutes: 40 }],
  activitiesCompleted: { reviews: 4 },
  assessments: [],
};

it("renders skill histories, retention and the retake link", async () => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(data), { status: 200 }));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><Progress /></MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText("Indicative estimate, not a certification")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Grammar: from A2 on 1 Oct to B1 on 30 Nov" })).toBeInTheDocument();
  expect(screen.getByText("75% · 4 reviews")).toBeInTheDocument();
  expect(screen.getByText("no data")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Retake assessment" })).toHaveAttribute("href", "/assessment");
});
