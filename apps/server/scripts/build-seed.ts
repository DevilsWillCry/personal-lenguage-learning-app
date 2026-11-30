// Usage: pnpm build-seed [contentDir] [outFile]   (defaults: <repo>/content -> <repo>/.seed/seed.sql)
// Reads the content tree, validates it with zod and writes the idempotent seed SQL.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { buildSeedSql, type ContentFile } from "../src/seed/build";

const ROOT = resolve(__dirname, "../../..");

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

function loadContentFiles(contentDir: string): ContentFile[] {
  return walk(contentDir)
    .filter((p) => /\.(md|json|txt)$/.test(p))
    .map((p) => ({
      path: `content/${relative(contentDir, p).split("\\").join("/")}`,
      content: readFileSync(p, "utf8"),
    }));
}

function main(): void {
  const contentDir = resolve(process.argv[2] ?? join(ROOT, "content"));
  const out = resolve(process.argv[3] ?? join(ROOT, ".seed/seed.sql"));
  const sql = buildSeedSql(loadContentFiles(contentDir));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, sql);
  console.log(`Wrote ${out} (${sql.length} bytes)`);
}

try {
  main();
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
