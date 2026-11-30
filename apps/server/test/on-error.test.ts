import { env } from "cloudflare:test";
import { HTTPException } from "hono/http-exception";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AiUnavailableError } from "../src/ai/types";
import { createApp } from "../src/app";

// /boom sits outside /api/*, so the session middleware does not interfere.
async function callThrowing(err: Error): Promise<Response> {
  const app = createApp();
  app.get("/boom", () => {
    throw err;
  });
  return app.request("/boom", {}, env);
}

afterEach(() => vi.restoreAllMocks());

describe("app.onError", () => {
  it("maps AiUnavailableError to 503 with its message", async () => {
    const res = await callThrowing(new AiUnavailableError("llm"));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ message: 'AI capability "llm" is not available' });
  });

  it("maps unknown errors to a generic 500 without leaking details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await callThrowing(new Error("secret db detail"));
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ message: "Internal error" });
    expect(text).not.toContain("secret");
    expect(text).not.toContain("at ");
  });

  it("passes HTTPException responses through", async () => {
    const res = await callThrowing(new HTTPException(418, { message: "teapot" }));
    expect(res.status).toBe(418);
    expect(await res.text()).toBe("teapot");
  });
});
