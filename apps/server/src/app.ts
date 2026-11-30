import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import { AiUnavailableError } from "./ai/types";
import { getAiCapabilities } from "./ai/registry";
import { assessmentRoutes } from "./assessment/routes";
import { authRoutes } from "./auth/routes";
import { dashboardRoutes } from "./dashboard/routes";
import { exerciseRoutes } from "./exercises/routes";
import { comparisonRoutes, grammarRoutes } from "./grammar/routes";
import { requireSession } from "./auth/middleware";
import type { DB, Env } from "./env";
import { profileRoutes } from "./profile/routes";
import { readingRoutes } from "./reading/routes";
import { reviewRoutes } from "./reviews/routes";
import { sessionRoutes } from "./sessions/routes";
import { dictionaryRoutes, vocabRoutes } from "./vocab/routes";

const MAX_WRITE_BYTES = 64 * 1024;
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export type AppEnv = { Bindings: Env; Variables: { db: DB } };

export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.onError((err, c) => {
    if (err instanceof HTTPException) return err.getResponse();
    if (err instanceof AiUnavailableError) return c.json({ message: err.message }, 503);
    console.error(err);
    return c.json({ message: "Internal error" }, 500);
  });

  // Default cap for every write; the one route that takes long pasted texts keeps its own, larger limit.
  const writeLimit = bodyLimit({ maxSize: MAX_WRITE_BYTES, onError: (c) => c.json({ message: "Request body too large" }, 413) });
  app.use("/api/*", (c, next) =>
    SAFE_METHODS.has(c.req.method) || (c.req.method === "POST" && c.req.path === "/api/readings") ? next() : writeLimit(c, next));
  app.use("/api/*", requireSession);
  app.get("/api/health", (c) => c.json({ ok: true }));
  app.route("/api/auth", authRoutes);
  app.route("/api/vocab", vocabRoutes);
  app.route("/api/dictionary", dictionaryRoutes);
  app.route("/api/reviews", reviewRoutes);
  app.route("/api/profile", profileRoutes);
  app.route("/api/assessments", assessmentRoutes);
  app.route("/api/readings", readingRoutes);
  app.route("/api/exercises", exerciseRoutes);
  app.route("/api/grammar", grammarRoutes);
  app.route("/api/comparisons", comparisonRoutes);
  app.route("/api/dashboard", dashboardRoutes);
  app.route("/api/sessions", sessionRoutes);
  app.get("/api/ai/capabilities", (c) => c.json(getAiCapabilities(c.env)));

  return app;
}
