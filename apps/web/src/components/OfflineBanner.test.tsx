import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../api/client";
import { OfflineBanner } from "./OfflineBanner";

const TEXT = "You're offline — changes won't be saved until you reconnect";

afterEach(() => {
  vi.unstubAllGlobals();
  act(() => {
    window.dispatchEvent(new Event("online"));
  });
});

describe("OfflineBanner", () => {
  it("is hidden while online", () => {
    render(<OfflineBanner />);
    expect(screen.queryByText(TEXT)).not.toBeInTheDocument();
  });

  it("shows on the offline event and hides on online", () => {
    render(<OfflineBanner />);
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(screen.getByRole("status")).toHaveTextContent(TEXT);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(screen.queryByText(TEXT)).not.toBeInTheDocument();
  });

  it("shows when api() fails with a network error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    render(<OfflineBanner />);
    await act(async () => {
      await expect(api("/api/x")).rejects.toThrow(TypeError);
    });
    expect(screen.getByText(TEXT)).toBeInTheDocument();
  });

  it("clears after a successful api() call", async () => {
    render(<OfflineBanner />);
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 200 })));
    await act(async () => {
      await api("/api/x");
    });
    expect(screen.queryByText(TEXT)).not.toBeInTheDocument();
  });
});
