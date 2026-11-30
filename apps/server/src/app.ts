import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { AiUnavailableError } from "./ai/types";
import { getAiCapabilities } from "./ai/registry";
import { assessmentRoutes } from "./assessment/routes";
import { authRoutes } from "./auth/routes";
import { exerciseRoutes } from "./exercises/routes";
import { requireSession } from "./auth/middleware";
import type { DB, Env } from "./env";
import { profileRoutes } from "./profile/routes";
import { readingRoutes } from "./reading/routes";
import { reviewRoutes } from "./reviews/routes";
import { dictionaryRoutes, vocabRoutes } from "./vocab/routes";

export type AppEnv = { Bindings: Env; Variables: { db: DB } };

export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.onError((err, c) => {
    if (err instanceof HTTPException) return err.getResponse();
    if (err instanceof AiUnavailableError) return c.json({ message: err.message }, 503);
    console.error(err);
    return c.json({ message: "Internal error" }, 500);
  });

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
  app.get("/api/ai/capabilities", (c) => c.json(getAiCapabilities(c.env)));

  return app;
}
