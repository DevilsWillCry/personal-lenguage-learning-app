import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DashboardResponse } from "@lla/shared";
import { blockHref } from "../components/PlanBlocks";
import { Dashboard } from "./Dashboard";

afterEach(() => vi.restoreAllMocks());

const skills = (["reading", "listening", "speaking", "writing", "vocabulary", "grammar", "pronunciation"] as const)
  .map((skill) => ({ skill, cefr: "B1" as const, score: 50, confidence: skill === "grammar" ? "medium" as const : "none" as const, source: "declared" as const }));

const data = (minutes: number, active: DashboardResponse["activeSession"] = null): DashboardResponse => ({
  overall: { cefr: "B1", label: "Indicative estimate, not a certification", assessed: true },
  skills,
  goal: { targetLevel: "B2", dailyMinutes: 25, professionalGoal: null },
  studyMinutesWeek: 30,
  vocabStats: { new: 3, learning: 2, consolidating: 0, learned: 1, mastered: 0, forgotten: 0, pending: 2 },
  dueToday: 4,
  recurringErrors: [{ tag: "grammar.articles.article_usage", labelEs: "Uso de artículos", count: 3, topicSlug: "articles" }],
  weekly: Array.from({ length: 7 }, (_, i) => ({ date: `2026-11-${24 + i}`, minutes: i === 6 ? 30 : 0, reviews: i === 6 ? 4 : 0 })),
  plan: [
    { kind: "reviews", minutes: 1, reasonEs: "Porque tienes 4 repasos vencidos.", target: { count: 4 } },
    { kind: "grammar_reinforcement", minutes: Math.round(minutes * 0.2), reasonEs: "Porque fallas «Uso de artículos».", target: { slug: "articles" } },
    { kind: "reading", minutes: minutes - 1 - Math.round(minutes * 0.2), reasonEs: "Input a tu nivel.", target: { cefr: "B2" } },
  ],
  hasAssessment: false,
  activeSession: active,
});

function setup() {
  const calls: { method: string; url: string; body?: string }[] = [];
  let active: DashboardResponse["activeSession"] = null;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    calls.push({ method, url, body: init?.body as string | undefined });
    const m = /minutes=(\d+)/.exec(url);
    if (m) return new Response(JSON.stringify(data(Number(m[1]), active)), { status: 200 });
    if (url === "/api/sessions") {
      active = { id: "s1", startedAt: new Date().toISOString(), plannedMinutes: 25 };
      return new Response(JSON.stringify({ id: "s1" }), { status: 201 });
    }
    if (url === "/api/sessions/s1/finish") {
      active = null;
      return new Response(JSON.stringify({ actualMinutes: 10, accuracy: 0.8 }), { status: 200 });
    }
    return new Response("{}", { status: 404 });
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><Dashboard /></MemoryRouter>
    </QueryClientProvider>,
  );
  return calls;
}

describe("Dashboard", () => {
  it("shows the data blocks, unassessed skills and the assessment call to action", async () => {
    setup();
    await screen.findByText("Indicative estimate, not a certification");
    expect(screen.getAllByText("Not assessed yet")).toHaveLength(6);
    expect(screen.getByRole("link", { name: "Take the placement assessment" })).toHaveAttribute("href", "/assessment");
    expect(screen.getByRole("link", { name: "Uso de artículos" })).toHaveAttribute("href", "/learn/grammar/articles");
    expect(within(screen.getByRole("region", { name: "This week" })).getAllByRole("listitem")).toHaveLength(7);
  });

  it("links each plan block to its activity and refetches for another budget", async () => {
    const calls = setup();
    const plan = await screen.findByRole("region", { name: "Today's plan" });
    const links = within(plan).getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(links).toEqual(["/practice/reviews", "/learn/grammar/articles", "/library?cefr=B2"]);
    fireEvent.click(within(plan).getByRole("button", { name: "40 min" }));
    await waitFor(() => expect(calls.some((c) => c.url === "/api/dashboard?minutes=40")).toBe(true));
    await waitFor(() => expect(within(plan).getByRole("button", { name: "40 min" })).toHaveAttribute("aria-pressed", "true"));
  });

  it("starts a session and finishes it with the perceived difficulty", async () => {
    const calls = setup();
    fireEvent.click(await screen.findByRole("button", { name: "Start" }));
    await waitFor(() => expect(calls.find((c) => c.url === "/api/sessions")).toBeTruthy());
    const startBody = JSON.parse(calls.find((c) => c.url === "/api/sessions")!.body!);
    expect(startBody).toMatchObject({ plannedMinutes: 25 });
    expect(startBody.plan).toHaveLength(3);

    fireEvent.click(await screen.findByRole("button", { name: "Finish session" }));
    const dialog = screen.getByRole("dialog");
    const submit = within(dialog).getByRole("button", { name: "Finish session" });
    expect(submit).toBeDisabled();
    fireEvent.click(within(dialog).getByRole("radio", { name: "4 – Hard" }));
    fireEvent.click(submit);
    await waitFor(() => expect(calls.find((c) => c.url === "/api/sessions/s1/finish")?.body).toBe(JSON.stringify({ perceivedDifficulty: 4 })));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(await screen.findByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("passes the plan's new-card count to the review session", () => {
    expect(blockHref({ kind: "new_words", minutes: 5, reasonEs: "x", target: { count: 4 } })).toBe("/practice/reviews?newLimit=4");
    expect(blockHref({ kind: "new_words", minutes: 5, reasonEs: "x" })).toBe("/practice/reviews");
  });

  it("sends vocabulary reinforcement to the personal dictionary", () => {
    expect(blockHref({ kind: "vocab_reinforcement", minutes: 5, reasonEs: "x", target: { cefr: "B1" } })).toBe("/library/vocab");
  });
});
