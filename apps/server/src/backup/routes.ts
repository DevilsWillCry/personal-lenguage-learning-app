import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { ImportInput } from "@lla/shared";
import type { AppEnv } from "../app";
import { exportPage, isUserTable } from "./export";
import { importRows, ImportValidationError } from "./import";

/**
 * Import batches carry whole rows, and one pasted reading alone can be ~360 KB JSON-escaped, so this route has
 * its own cap instead of the global 64 KB one; the client splits batches well below it.
 */
export const IMPORT_BODY_BYTES = 1024 * 1024;

const ExportQuery = z.object({
  table: z.string().refine(isUserTable, "Not a user table"),
  cursor: z.string().min(1).max(200).optional(),
});

export const exportRoutes = new Hono<AppEnv>();

exportRoutes.get("/", async (c) => {
  const q = ExportQuery.safeParse(c.req.query());
  if (!q.success) return c.json({ message: "Invalid input", issues: q.error.issues }, 400);
  return c.json(await exportPage(c.env.DB, q.data.table, q.data.cursor));
});

export const importRoutes = new Hono<AppEnv>();

importRoutes.post(
  "/",
  bodyLimit({ maxSize: IMPORT_BODY_BYTES, onError: (c) => c.json({ message: "Import batch too large" }, 413) }),
  async (c) => {
    const parsed = ImportInput.safeParse(await c.req.json().catch(() => undefined));
    if (!parsed.success) return c.json({ message: "Invalid input", issues: parsed.error.issues }, 400);
    try {
      return c.json({ imported: await importRows(c.env.DB, parsed.data.table, parsed.data.rows) });
    } catch (err) {
      if (err instanceof ImportValidationError) return c.json({ message: err.message }, 400);
      throw err;
    }
  },
);
