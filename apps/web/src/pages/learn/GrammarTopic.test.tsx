import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GrammarDetail } from "@lla/shared";
import { GrammarTopic } from "./GrammarTopic";

afterEach(() => vi.restoreAllMocks());

const DETAIL: GrammarDetail = {
  topic: {
    slug: "modal-verbs", title: "Modal verbs", category: "Modal Verbs", cefr: "B1",
    explanationMd: "Usa **could** para posibilidad. <script>alert(1)</script>", structureMd: "`modal + verb`", contrastsMd: "", situationsMd: "En reuniones.",
  },
  examples: [{ id: "e1", sentenceEn: "Could you help?", translationEs: "¿Podrías ayudar?", contextLabel: "team chat" }],
  mistakes: [{ id: "m1", wrong: "I must to go.", right: "I must go.", explanation: "Sin to." }],
  exercises: [{ id: "exercise:modal-verbs:a", type: "cloze", text: "She _____ swim.", instruction: "Complete.", words: null }],
  freeProduction: { id: "exercise:modal-verbs:free-production", text: "Write three sentences." },
  inSrs: false,
};

function setup() {
  const calls: string[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    calls.push(`${init?.method ?? "GET"} ${url}`);
    if (url === "/api/grammar/modal-verbs" ) return new Response(JSON.stringify(DETAIL), { status: 200 });
    if (url.endsWith("/attempt")) return new Response(JSON.stringify({ isCorrect: false, explanation: "Usa can.", correctAnswer: "can" }), { status: 200 });
    if (url.endsWith("/srs")) return new Response(JSON.stringify({ created: true }), { status: 201 });
    return new Response("{}", { status: 404 });
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={["/learn/grammar/modal-verbs"]}>
        <Routes><Route path="/learn/grammar/:slug" element={<GrammarTopic />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return calls;
}

describe("GrammarTopic", () => {
  it("renders the sections in order, without executing raw HTML", async () => {
    setup();
    await screen.findByText("Explanation");
    const headings = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual(["Explanation", "Structure", "Examples", "Situations", "Common mistakes", "Exercises", "Free production"]);
    expect(document.querySelector("script")).toBeNull();
  });

  it("gives immediate feedback with the explanation", async () => {
    setup();
    fireEvent.change(await screen.findByLabelText("Your answer"), { target: { value: "could" } });
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(await screen.findByText(/Not quite\. Answer: can/)).toBeInTheDocument();
    expect(screen.getByText("Usa can.")).toBeInTheDocument();
  });

  it("sends the time spent answering, from the first keystroke", async () => {
    const calls: { url: string; body: string }[] = [];
    const fetchMock = vi.spyOn(globalThis, "fetch");
    setup();
    fetchMock.mockImplementation(async (input, init) => {
      calls.push({ url: String(input), body: String(init?.body) });
      return new Response(JSON.stringify({ isCorrect: true, explanation: null, correctAnswer: null }), { status: 200 });
    });
    const input = await screen.findByLabelText("Your answer");
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000);
    fireEvent.change(input, { target: { value: "c" } });
    now.mockReturnValue(5_000);
    fireEvent.change(input, { target: { value: "can" } });
    now.mockReturnValue(8_000);
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    await waitFor(() => expect(calls.find((c) => c.url.endsWith("/attempt"))).toBeDefined());
    expect(JSON.parse(calls.find((c) => c.url.endsWith("/attempt"))!.body)).toEqual({ response: "can", durationMs: 7_000 });
  });

  it("adds the topic to reviews", async () => {
    const calls = setup();
    fireEvent.click(await screen.findByRole("button", { name: "Add to reviews" }));
    await waitFor(() => expect(calls).toContain("POST /api/grammar/modal-verbs/srs"));
    expect(await screen.findByText("In your reviews.")).toBeInTheDocument();
  });
});
