import type { Context } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import type { AppEnv } from "../app";

export const SESSION_COOKIE = "sid";
export const SESSION_MAX_AGE_S = 30 * 24 * 60 * 60;

export async function startSession(c: Context<AppEnv>): Promise<void> {
  const exp = Date.now() + SESSION_MAX_AGE_S * 1000;
  await setSignedCookie(c, SESSION_COOKIE, JSON.stringify({ exp }), c.env.SESSION_SECRET, {
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_S,
  });
}

export function endSession(c: Context<AppEnv>): void {
  deleteCookie(c, SESSION_COOKIE, { path: "/", secure: true });
}

export async function hasValidSession(c: Context<AppEnv>): Promise<boolean> {
  const raw = await getSignedCookie(c, c.env.SESSION_SECRET, SESSION_COOKIE);
  if (!raw) return false; // missing, or false when the signature does not match
  try {
    const { exp } = JSON.parse(raw) as { exp?: unknown };
    return typeof exp === "number" && exp > Date.now();
  } catch {
    return false;
  }
}
