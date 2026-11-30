import { env, SELF } from "cloudflare:test";
import { serializeSigned } from "hono/utils/cookie";
import { beforeEach, describe, expect, it } from "vitest";

const PASSWORD = "correct horse";
const URL_BASE = "https://example.com";

function login(password: string) {
  return SELF.fetch(`${URL_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
}

function cookieFrom(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0]!;
}

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM login_attempts").run();
});

describe("auth", () => {
  it("rejects protected routes without a cookie", async () => {
    const res = await SELF.fetch(`${URL_BASE}/api/ai/capabilities`);
    expect(res.status).toBe(401);
  });

  it("leaves health public", async () => {
    expect((await SELF.fetch(`${URL_BASE}/api/health`)).status).toBe(200);
  });

  it("logs in with the right password and sets a hardened cookie", async () => {
    const res = await login(PASSWORD);
    expect(res.status).toBe(204);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Max-Age=2592000");
    const me = await SELF.fetch(`${URL_BASE}/api/auth/me`, { headers: { Cookie: cookieFrom(res) } });
    expect(me.status).toBe(200);
    expect(await me.json()).toEqual({ ok: true });
  });

  it("rejects a wrong password with 401", async () => {
    expect((await login("nope")).status).toBe(401);
  });

  it("locks out after 5 failures, even for the right password", async () => {
    for (let i = 0; i < 5; i++) expect((await login("nope")).status).toBe(401);
    expect((await login(PASSWORD)).status).toBe(429);
  });

  it("rejects an expired session cookie", async () => {
    const cookie = await serializeSigned(
      "sid",
      JSON.stringify({ exp: Date.now() - 1000 }),
      env.SESSION_SECRET,
    );
    const res = await SELF.fetch(`${URL_BASE}/api/auth/me`, { headers: { Cookie: cookie.split(";")[0]! } });
    expect(res.status).toBe(401);
  });

  it("rejects a tampered cookie", async () => {
    const good = cookieFrom(await login(PASSWORD));
    const tampered = good.slice(0, -4) + "AAAA";
    const res = await SELF.fetch(`${URL_BASE}/api/auth/me`, { headers: { Cookie: tampered } });
    expect(res.status).toBe(401);
  });

  it("rejects a cookie signed with another secret", async () => {
    const cookie = await serializeSigned("sid", JSON.stringify({ exp: Date.now() + 1e6 }), "other");
    const res = await SELF.fetch(`${URL_BASE}/api/auth/me`, { headers: { Cookie: cookie.split(";")[0]! } });
    expect(res.status).toBe(401);
  });

  it("logout clears the cookie for a logged-in session", async () => {
    const cookie = cookieFrom(await login(PASSWORD));
    const res = await SELF.fetch(`${URL_BASE}/api/auth/logout`, { method: "POST", headers: { Cookie: cookie } });
    expect(res.status).toBe(204);
    expect(res.headers.get("set-cookie") ?? "").toMatch(/sid=;|Max-Age=0/);
  });

  it("logout without a session is 401", async () => {
    const res = await SELF.fetch(`${URL_BASE}/api/auth/logout`, { method: "POST" });
    expect(res.status).toBe(401);
  });
});
