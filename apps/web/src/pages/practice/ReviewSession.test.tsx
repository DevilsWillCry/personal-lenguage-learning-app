import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReviewPrompt } from "@lla/shared";
import { ApiError } from "../../api/client";
import { isFinalFailure, ReviewSession } from "./ReviewSession";

afterEach(() => vi.restoreAllMocks());

const RECALL: ReviewPrompt = {
  cardId: "c1",
  cardType: "recall",
  itemId: "i1",
  prompt: { kind: "recall", cue: "no (hacer)", pos: "verb" },
  accepted: ["don't"],
};
const PRODUCTION: ReviewPrompt = {
  cardId: "c2",
  cardType: "production",
  itemId: "i2",
  prompt: {
    kind: "production", term: "would", meaning: "hypothetical",
    rubric: ["Did I use it with the correct meaning?", "Is the structure correct?"],
  },
};

function mockApi(queue: ReviewPrompt[], post: () => Promise<Response>) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    if (url.startsWith("/api/reviews/queue")) return new Response(JSON.stringify(queue), { status: 200 });
    if (init?.method === "POST") return post();
    return new Response("{}", { status: 404 });
  });
}

function renderSession(url = "/practice/reviews") {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[url]}><ReviewSession /></MemoryRouter>
    </QueryClientProvider>,
  );
}

const ok = () => Promise.resolve(new Response(JSON.stringify({ nextDue: "2026-03-02T00:00:00Z" }), { status: 200 }));

describe("ReviewSession", () => {
  it("asks the queue for the plan's new-card count when the URL carries one", async () => {
    const fetchMock = mockApi([RECALL], ok);
    renderSession("/practice/reviews?newLimit=3");
    await screen.findByLabelText("Your answer");
    expect(String(fetchMock.mock.calls[0]![0])).toBe("/api/reviews/queue?limit=50&newLimit=3");
  });

  it("asks for the default queue without a newLimit", async () => {
    const fetchMock = mockApi([RECALL], ok);
    renderSession();
    await screen.findByLabelText("Your answer");
    expect(String(fetchMock.mock.calls[0]![0])).toBe("/api/reviews/queue?limit=50");
  });

  it("suggests Good for 'dont' when \"don't\" is accepted", async () => {
    mockApi([RECALL], ok);
    renderSession();
    const input = await screen.findByLabelText("Your answer");
    fireEvent.change(input, { target: { value: "dont" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await screen.findByText("Suggested: Good")).toBeInTheDocument();
    expect(screen.getByText("don't")).toBeInTheDocument();
  });

  it("lets the user override the suggestion with shortcut keys", async () => {
    const fetchMock = mockApi([RECALL], ok);
    renderSession();
    const input = await screen.findByLabelText("Your answer");
    fireEvent.change(input, { target: { value: "dont" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await screen.findByText("Suggested: Good");
    fireEvent.keyDown(window, { key: "2" });
    await waitFor(() => expect(fetchMock.mock.calls.some(([, i]) => i?.method === "POST")).toBe(true));
    const [url, init] = fetchMock.mock.calls.find(([, i]) => i?.method === "POST")!;
    expect(url).toBe("/api/reviews/c1");
    const body = JSON.parse(init!.body as string);
    expect(body).toMatchObject({ rating: "hard", responseText: "dont" });
    expect(await screen.findByText(/Session complete/)).toBeInTheDocument();
  });

  it("keeps the answer and retries with the same idempotency key after a failure", async () => {
    let calls = 0;
    const fetchMock = mockApi([RECALL], () => {
      calls++;
      return calls === 1 ? Promise.reject(new TypeError("Failed to fetch")) : ok();
    });
    renderSession();
    const input = await screen.findByLabelText("Your answer");
    fireEvent.change(input, { target: { value: "dont" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await screen.findByText("Suggested: Good");
    fireEvent.keyDown(window, { key: "Enter" });
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not be saved/i);
    expect(screen.getByLabelText("Your answer")).toHaveValue("dont");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText(/Session complete/)).toBeInTheDocument();
    const posts = fetchMock.mock.calls.filter(([, i]) => i?.method === "POST").map(([, i]) => JSON.parse(i!.body as string));
    expect(posts).toHaveLength(2);
    expect(posts[1].idempotencyKey).toBe(posts[0].idempotencyKey);
    expect(posts[1].rating).toBe("good");
  });

  const answerAndAccept = async () => {
    const input = await screen.findByLabelText("Your answer");
    fireEvent.change(input, { target: { value: "dont" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await screen.findByText("Suggested: Good");
    fireEvent.keyDown(window, { key: "Enter" });
  };

  it("skips a card the server rejects (4xx) with a short message instead of retrying forever", async () => {
    const fetchMock = mockApi([RECALL, PRODUCTION], () => Promise.resolve(new Response(JSON.stringify({ message: "Card not found" }), { status: 404 })));
    renderSession();
    await answerAndAccept();
    expect(await screen.findByRole("status")).toHaveTextContent(/could not be saved and was skipped/i);
    expect(await screen.findByRole("button", { name: "Show answer" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    expect(fetchMock.mock.calls.filter(([, i]) => i?.method === "POST")).toHaveLength(1);
  });

  it("treats only lasting 4xx rejections as final", () => {
    expect([400, 404, 409, 413].map((n) => isFinalFailure(new ApiError(n, "x")))).toEqual([true, true, true, true]);
    expect([401, 408, 429, 500, 503].map((n) => isFinalFailure(new ApiError(n, "x")))).toEqual([false, false, false, false, false]);
    expect(isFinalFailure(new TypeError("Failed to fetch"))).toBe(false);
  });

  it.each([500, 429, 408])("keeps the retry for a %i response", async (status) => {
    mockApi([RECALL], () => Promise.resolve(new Response("{}", { status })));
    renderSession();
    await answerAndAccept();
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not be saved/i);
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("sends the answered exerciseId for grammar cards", async () => {
    const grammar: ReviewPrompt = {
      cardId: "g1", cardType: "grammar_cloze", exerciseId: "e7",
      prompt: { kind: "grammar", exerciseType: "cloze", instruction: null, text: "I ___ help you.", words: null },
      accepted: ["would"],
    };
    const fetchMock = mockApi([grammar], ok);
    renderSession();
    const input = await screen.findByLabelText("Your answer");
    fireEvent.change(input, { target: { value: "would" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await screen.findByText("Suggested: Good");
    fireEvent.keyDown(window, { key: "Enter" });
    expect(await screen.findByText(/Session complete/)).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls.find(([, i]) => i?.method === "POST")!;
    expect(JSON.parse(init!.body as string)).toMatchObject({ rating: "good", exerciseId: "e7" });
  });

  it("shows the self-assessment rubric on production cards", async () => {
    mockApi([PRODUCTION], ok);
    renderSession();
    fireEvent.click(await screen.findByRole("button", { name: "Show answer" }));
    expect(screen.getByText("Did I use it with the correct meaning?")).toBeInTheDocument();
    expect(screen.getByText("Is the structure correct?")).toBeInTheDocument();
    expect(screen.queryByText(/Suggested:/)).not.toBeInTheDocument();
  });
});
