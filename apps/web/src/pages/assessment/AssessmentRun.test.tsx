import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AssessmentBlock, AssessmentResults, AssessmentSummary } from "@lla/shared";
import { AssessmentResult } from "./AssessmentResult";
import { AssessmentRun } from "./AssessmentRun";

afterEach(() => vi.restoreAllMocks());

const YESNO: AssessmentBlock = {
  step: "vocab_yesno", progress: 0, items: [{ id: "a", word: "garden" }, { id: "b", word: "brell" }],
};
const GRAMMAR: AssessmentBlock = {
  step: "grammar", progress: 2 / 9, level: "A2", items: [{ id: "g1", prompt: "Yesterday I ___ (go) home." }],
};
const RESULTS: AssessmentResults = {
  vocabulary: { cefr: "B1", score: 40, estimatedSize: 2800 },
  grammar: { cefr: "B2", score: 33 },
  reading: { cefr: "B1", score: 60 },
};

function renderAt(path: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/assessment/:id" element={<AssessmentRun />} />
          <Route path="/assessment/:id/result" element={<AssessmentResult />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AssessmentRun", () => {
  it("collects yes/no answers, sends them in one block and moves on without showing correctness", async () => {
    const blocks = [YESNO, GRAMMAR];
    const posts: unknown[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith("/next")) return new Response(JSON.stringify(blocks[0]), { status: 200 });
      if (url.endsWith("/answers")) {
        posts.push(JSON.parse(String(init!.body)));
        blocks.shift();
        return new Response(JSON.stringify({ saved: 2 }), { status: 200 });
      }
      return new Response("{}", { status: 404 });
    });
    renderAt("/assessment/x1");
    expect(await screen.findByText("garden")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /I know it/ }));
    expect(screen.getByText("brell")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "n" });
    expect(await screen.findByText("Yesterday I ___ (go) home.")).toBeInTheDocument();
    expect(posts).toEqual([{ answers: [{ itemId: "a", response: true }, { itemId: "b", response: false }] }]);
    expect(screen.queryByText(/^(correct|incorrect|wrong|right)\b/i)).not.toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "22");
  });

  it("finishes when the server says done and shows the results with the disclaimer", async () => {
    const summary: AssessmentSummary = { id: "x1", startedAt: "2026-11-30T10:00:00Z", finishedAt: "2026-11-30T10:20:00Z", results: RESULTS };
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/next")) return new Response(JSON.stringify({ step: "done", progress: 1 }), { status: 200 });
      if (url.endsWith("/finish")) return new Response(JSON.stringify(RESULTS), { status: 200 });
      if (url.endsWith("/x1")) return new Response(JSON.stringify(summary), { status: 200 });
      return new Response("{}", { status: 404 });
    });
    renderAt("/assessment/x1");
    expect(await screen.findByText("Indicative estimate, not a certification")).toBeInTheDocument();
    expect(screen.getByText("B2")).toBeInTheDocument();
    expect(screen.getByText(/About 2,800 words/)).toBeInTheDocument();
    await waitFor(() => expect(fetchMock.mock.calls.filter(([u]) => String(u).endsWith("/finish"))).toHaveLength(1));
  });
});
