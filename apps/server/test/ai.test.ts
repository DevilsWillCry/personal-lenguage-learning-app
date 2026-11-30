import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("GET /api/ai/capabilities", () => {
  it("reports every AI capability as unavailable", async () => {
    const loginRes = await SELF.fetch("https://example.com/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "correct horse" }),
    });
    expect(loginRes.status).toBe(204);
    const cookie = (loginRes.headers.get("set-cookie") ?? "").split(";")[0]!;
    const res = await SELF.fetch("https://example.com/api/ai/capabilities", {
      headers: { Cookie: cookie },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      llm: false,
      stt: false,
      tts: false,
      pronunciation: false,
    });
  });

  it("requires an authenticated session", async () => {
    const res = await SELF.fetch("https://example.com/api/ai/capabilities");
    expect(res.status).toBe(401);
  });
});
