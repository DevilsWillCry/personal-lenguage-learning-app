import { Hono } from "hono";
import { getAiCapabilities } from "./ai/registry";
import type { DB, Env } from "./env";

export type AppEnv = { Bindings: Env; Variables: { db: DB } };

export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.get("/api/health", (c) => c.json({ ok: true }));
  app.get("/api/ai/capabilities", (c) => c.json(getAiCapabilities(c.env)));

  return app;
}
