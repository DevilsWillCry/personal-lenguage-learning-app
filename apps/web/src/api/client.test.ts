import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "./client";

const assign = vi.fn();

beforeEach(() => {
  vi.stubGlobal("location", { pathname: "/", assign });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  assign.mockClear();
});

describe("api() 401 handling", () => {
  it("redirects to /login on 401 from a normal call", async () => {
    await expect(api("/api/ai/capabilities")).rejects.toBeInstanceOf(ApiError);
    expect(assign).toHaveBeenCalledWith("/login");
  });

  it("does not redirect for the login call itself", async () => {
    await expect(api("/api/auth/login", { method: "POST", body: "{}" })).rejects.toMatchObject({ status: 401 });
    expect(assign).not.toHaveBeenCalled();
  });

  it("does not redirect when already on /login", async () => {
    vi.stubGlobal("location", { pathname: "/login", assign });
    await expect(api("/api/ai/capabilities")).rejects.toBeInstanceOf(ApiError);
    expect(assign).not.toHaveBeenCalled();
  });
});
