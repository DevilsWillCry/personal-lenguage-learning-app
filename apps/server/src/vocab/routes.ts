import { Hono, type Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";
import { LexicalItemInput, lemmaKey, SaveFromContextInput, VocabListQuery } from "@lla/shared";
import type { AppEnv } from "../app";
import { getDb } from "../db/client";
import { DictionaryUpstreamError, lookupDictionary } from "./dictionary";
import { createItem, deleteItem, findByLemma, getItem, itemStats, listItems, saveFromContext, updateItem } from "./repo";

async function parseBody<S extends z.ZodType>(c: Context<AppEnv>, schema: S): Promise<z.output<S>> {
  const body = await c.req.json().catch(() => undefined);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new HTTPException(400, { res: c.json({ message: "Invalid input", issues: parsed.error.issues }, 400) });
  }
  return parsed.data;
}

export const vocabRoutes = new Hono<AppEnv>();

vocabRoutes.get("/", async (c) => {
  const parsed = VocabListQuery.safeParse(c.req.query());
  if (!parsed.success) return c.json({ message: "Invalid query", issues: parsed.error.issues }, 400);
  const { status, q, pending } = parsed.data;
  return c.json(await listItems(getDb(c.env), { status, q: q || undefined, pending: pending === "1" }, new Date()));
});

vocabRoutes.get("/stats", async (c) => c.json(await itemStats(getDb(c.env), new Date())));

vocabRoutes.post("/save-from-context", async (c) => {
  const input = await parseBody(c, SaveFromContextInput);
  const db = getDb(c.env);
  const lemma = lemmaKey(input.term);
  // Only look the word up when it is not saved yet.
  let entry = null;
  if (!(await findByLemma(db, lemma))) {
    try {
      entry = await lookupDictionary(lemma);
    } catch (err) {
      if (!(err instanceof DictionaryUpstreamError)) throw err;
    }
  }
  const { id, created } = await saveFromContext(db, input, entry, new Date());
  return c.json({ item: await getItem(db, id), created }, created ? 201 : 200);
});

vocabRoutes.get("/by-lemma/:lemma", async (c) => {
  const db = getDb(c.env);
  const row = await findByLemma(db, lemmaKey(decodeURIComponent(c.req.param("lemma"))));
  const item = row ? await getItem(db, row.id) : null;
  return item ? c.json(item) : c.json({ message: "Not found" }, 404);
});

vocabRoutes.get("/:id", async (c) => {
  const item = await getItem(getDb(c.env), c.req.param("id"));
  return item ? c.json(item) : c.json({ message: "Not found" }, 404);
});

vocabRoutes.post("/", async (c) => {
  const input = await parseBody(c, LexicalItemInput);
  const db = getDb(c.env);
  if (await findByLemma(db, lemmaKey(input.term))) return c.json({ message: "This word is already in your dictionary" }, 409);
  const id = await createItem(db, input, new Date());
  return c.json(await getItem(db, id), 201);
});

vocabRoutes.put("/:id", async (c) => {
  const input = await parseBody(c, LexicalItemInput);
  const db = getDb(c.env);
  const id = c.req.param("id");
  const clash = await findByLemma(db, lemmaKey(input.term));
  if (clash && clash.id !== id) return c.json({ message: "Another entry already uses this word" }, 409);
  if (!(await updateItem(db, id, input))) return c.json({ message: "Not found" }, 404);
  return c.json(await getItem(db, id));
});

vocabRoutes.delete("/:id", async (c) => {
  return (await deleteItem(getDb(c.env), c.req.param("id"))) ? c.body(null, 204) : c.json({ message: "Not found" }, 404);
});

export const dictionaryRoutes = new Hono<AppEnv>();

dictionaryRoutes.get("/:term", async (c) => {
  const term = c.req.param("term").trim();
  if (!term || term.length > 100) return c.json({ message: "Invalid term" }, 400);
  try {
    const entry = await lookupDictionary(term);
    return entry ? c.json(entry) : c.json({ message: "Not found" }, 404);
  } catch (err) {
    if (err instanceof DictionaryUpstreamError) return c.json({ message: "Dictionary unavailable" }, 502);
    throw err;
  }
});
