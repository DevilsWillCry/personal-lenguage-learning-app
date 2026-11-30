import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VocabEditor } from "./VocabEditor";

afterEach(() => vi.restoreAllMocks());

describe("VocabEditor", () => {
  it("submits the payload with added senses", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (_i, init) => {
      if (init?.method === "POST") return new Response(JSON.stringify({ id: "x", term: "would" }), { status: 201 });
      return new Response("{}", { status: 404 });
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter><VocabEditor /></MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.change(screen.getByLabelText("Term"), { target: { value: "would" } });
    fireEvent.click(screen.getByRole("button", { name: "Add sense" }));
    fireEvent.change(screen.getByLabelText("Definition (EN) 1"), { target: { value: "hypothetical" } });
    fireEvent.change(screen.getByLabelText("Translation (ES) 1"), { target: { value: "haría" } });
    fireEvent.click(screen.getByRole("button", { name: "Add sense" }));
    fireEvent.change(screen.getByLabelText("Definition (EN) 2"), { target: { value: "polite request" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const call = fetchMock.mock.calls.find(([, i]) => i?.method === "POST")!;
    expect(call[0]).toBe("/api/vocab");
    const body = JSON.parse(call[1]!.body as string);
    expect(body.term).toBe("would");
    expect(body.senses).toHaveLength(2);
    expect(body.senses[0]).toMatchObject({ definitionEn: "hypothetical", translationEs: "haría" });
    expect(body.senses[1]).toMatchObject({ definitionEn: "polite request" });
  });
});
