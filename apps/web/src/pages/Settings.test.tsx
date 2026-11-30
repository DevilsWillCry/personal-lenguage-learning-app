import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SettingsResponse } from "@lla/shared";
import { Settings } from "./Settings";

afterEach(() => vi.restoreAllMocks());

const settings: SettingsResponse = {
  nativeLanguage: "es", targetLanguage: "en", declaredLevel: "B1", targetLevel: "B2", professionalGoal: null,
  dailyMinutes: 25, timezone: "Europe/Madrid", requestRetention: 0.9, newCardsPerDay: 10,
};

function setup() {
  const calls: { method: string; url: string; body?: string }[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    calls.push({ method, url, body: init?.body as string | undefined });
    if (url === "/api/settings") return new Response(JSON.stringify({ ...settings, ...(init?.body ? JSON.parse(String(init.body)) : {}) }), { status: 200 });
    if (url === "/api/import") return new Response(JSON.stringify({ imported: 1, skipped: 0 }), { status: 200 });
    return new Response("{}", { status: 404 });
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><Settings /></MemoryRouter>
    </QueryClientProvider>,
  );
  return calls;
}

const exportJson = JSON.stringify({ version: 1, exportedAt: "2026-11-30T10:00:00Z", tables: { profile: [{ id: "p1" }] } });

describe("Settings", () => {
  it("saves the edited settings", async () => {
    const calls = setup();
    fireEvent.change(await screen.findByLabelText(/New cards per day/), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
    await screen.findByText("Saved.");
    const put = calls.find((c) => c.method === "PUT")!;
    expect(JSON.parse(put.body!)).toMatchObject({ newCardsPerDay: 20, requestRetention: 0.9, timezone: "Europe/Madrid" });
  });

  it("offers the theme toggle and log out", async () => {
    setup();
    expect(screen.getByRole("radio", { name: "Dark" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export data" })).toBeInTheDocument();
  });

  it("imports only after explicit confirmation", async () => {
    const calls = setup();
    const input = screen.getByLabelText("Import data");
    fireEvent.change(input, { target: { files: [new File([exportJson], "lla-export-2026-11-30.json", { type: "application/json" })] } });
    await screen.findByText("Overwrite your data?");
    expect(calls.some((c) => c.url === "/api/import")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Overwrite and import" }));
    await screen.findByText("Imported 1 rows.");
    const post = calls.find((c) => c.url === "/api/import")!;
    expect(JSON.parse(post.body!)).toEqual({ version: 1, table: "profile", rows: [{ id: "p1" }] });
  });

  it("cancelling the confirmation imports nothing", async () => {
    const calls = setup();
    fireEvent.change(screen.getByLabelText("Import data"), {
      target: { files: [new File([exportJson], "x.json", { type: "application/json" })] },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByText("Overwrite your data?")).toBeNull());
    expect(calls.some((c) => c.url === "/api/import")).toBe(false);
  });

  it("rejects a file with an unsupported version", async () => {
    setup();
    fireEvent.change(screen.getByLabelText("Import data"), {
      target: { files: [new File([JSON.stringify({ version: 9, tables: {} })], "x.json")] },
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Unsupported export version");
  });
});
