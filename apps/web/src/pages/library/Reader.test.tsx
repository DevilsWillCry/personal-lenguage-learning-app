import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReadingDetail } from "@lla/shared";
import { Reader } from "./Reader";

afterEach(() => vi.restoreAllMocks());

const DETAIL: ReadingDetail = {
  reading: {
    id: "r1", title: "Tests", cefr: "B1", topic: "Technology", wordCount: 3, difficulty: null, sourceKind: "user", status: "reading",
    body: "Tests matter a lot.", pedagogicalGoal: null, sourceUrl: null, license: null, author: null,
  },
  progress: { status: "reading", position: 0 },
  knownLemmas: {},
};

describe("Reader", () => {
  it("sends the time spent reading when the text is finished", async () => {
    const puts: unknown[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      if (init?.method === "PUT") {
        puts.push(JSON.parse(String(init.body)));
        return new Response(String(init.body), { status: 200 });
      }
      if (String(input) === "/api/readings/r1") return new Response(JSON.stringify(DETAIL), { status: 200 });
      return new Response("{}", { status: 404 });
    });
    const now = vi.spyOn(Date, "now").mockReturnValue(10_000);
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={["/library/readings/r1"]}>
          <Routes><Route path="/library/readings/:id" element={<Reader />} /></Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const finish = await screen.findByRole("button", { name: "Finish and practise" });
    now.mockReturnValue(130_000);
    fireEvent.click(finish);
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(puts[0]).toEqual({ status: "done", position: DETAIL.reading.body.length, durationMs: 120_000 });
  });
});
