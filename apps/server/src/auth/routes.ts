import { and, eq, gte, count } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv } from "../app";
import { getDb } from "../db/client";
import { loginAttempts } from "../db/schema";
import { verifyPassword } from "./password";
import { endSession, startSession } from "./session";

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

export const authRoutes = new Hono<AppEnv>();

authRoutes.post("/login", async (c) => {
  const db = getDb(c.env);
  const since = new Date(Date.now() - WINDOW_MS);
  const [row] = await db
    .select({ n: count() })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ok, false), gte(loginAttempts.at, since)));
  if ((row?.n ?? 0) >= MAX_FAILURES) {
    return c.json({ message: "Too many failed attempts. Try again in 15 minutes." }, 429);
  }

  const body = await c.req.json<{ password?: unknown }>().catch(() => ({}) as { password?: unknown });
  const password = typeof body.password === "string" ? body.password : "";
  const ok = await verifyPassword(password, c.env.APP_PASSWORD_HASH);
  await db.insert(loginAttempts).values({ ok });
  if (!ok) return c.json({ message: "Invalid password" }, 401);

  await startSession(c);
  return c.body(null, 204);
});

authRoutes.post("/logout", (c) => {
  endSession(c);
  return c.body(null, 204);
});

authRoutes.get("/me", (c) => c.json({ ok: true }));
