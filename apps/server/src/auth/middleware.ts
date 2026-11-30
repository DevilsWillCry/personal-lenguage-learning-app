import { createMiddleware } from "hono/factory";
import type { AppEnv } from "../app";
import { hasValidSession } from "./session";

const PUBLIC_PATHS = new Set(["/api/health", "/api/auth/login", "/api/auth/logout"]);

export const requireSession = createMiddleware<AppEnv>(async (c, next) => {
  if (PUBLIC_PATHS.has(c.req.path)) return next();
  if (!(await hasValidSession(c))) return c.json({ message: "Unauthorized" }, 401);
  return next();
});
