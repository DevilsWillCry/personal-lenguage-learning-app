import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("GET /api/ai/capabilities", () => {
  it("reports every AI capability as unavailable", async () => {
    const res = await SELF.fetch("https://example.com/api/ai/capabilities");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      llm: false,
      stt: false,
      tts: false,
      pronunciation: false,
    });
  });

  // Removed in Task 3, when the session middleware lands.
  it.todo("requires an authenticated session");
});
