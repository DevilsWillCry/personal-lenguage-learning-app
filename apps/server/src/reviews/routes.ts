import { Hono } from "hono";
import { ReviewInput, ReviewQueueQuery } from "@lla/shared";
import type { AppEnv } from "../app";
import { getDb } from "../db/client";
import { applyReview, IdempotencyConflictError, InvalidExerciseError } from "./apply";
import { loadQueue } from "./queue";

export const reviewRoutes = new Hono<AppEnv>();

reviewRoutes.get("/queue", async (c) => {
  const parsed = ReviewQueueQuery.safeParse(c.req.query());
  if (!parsed.success) return c.json({ message: "Invalid query", issues: parsed.error.issues }, 400);
  return c.json(await loadQueue(getDb(c.env), new Date(), parsed.data.limit, parsed.data.newLimit));
});

reviewRoutes.post("/:cardId", async (c) => {
  const parsed = ReviewInput.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ message: "Invalid input", issues: parsed.error.issues }, 400);
  try {
    const result = await applyReview(getDb(c.env), c.req.param("cardId"), parsed.data, new Date());
    return result ? c.json(result) : c.json({ message: "Card not found" }, 404);
  } catch (err) {
    if (err instanceof IdempotencyConflictError) return c.json({ message: err.message }, 409);
    if (err instanceof InvalidExerciseError) return c.json({ message: err.message }, 400);
    throw err;
  }
});
