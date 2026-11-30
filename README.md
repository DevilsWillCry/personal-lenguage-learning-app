# Language Learning App

Personal English-learning web app. Cloudflare Workers + D1 + Hono API serving a Vite React SPA (pnpm monorepo).

- `apps/server`: Hono Worker (API, D1, cron)
- `apps/web`: Vite + React SPA
- `packages/shared`: shared types

## Develop

```sh
pnpm install
cp apps/server/.dev.vars.example apps/server/.dev.vars
pnpm dev      # vite (web) + wrangler dev (api), /api proxied
pnpm test     # all workspaces
pnpm --filter web build
```

## Data, export and backups

- **Settings → Export data** downloads `lla-export-YYYY-MM-DD.json` (all user tables; seed content is not included).
  **Import data** restores such a file (`INSERT OR REPLACE`, it overwrites rows with the same id). Load the seed first
  (`pnpm seed` / `pnpm seed:remote`): user rows can point at seeded grammar topics, exercises and readings.
- `pnpm backup:pull` downloads a full SQL dump of the remote D1 database to `backups/lla-YYYY-MM-DD.sql` (gitignored).
- D1 Time Travel restores the database to any point in the last 7 days.
- A daily cron (03:00 UTC) snapshots the skill estimates and writes the export JSON to R2 as
  `backups/app-YYYY-MM-DD.json`, keeping the newest 14. **R2 is not enabled by default** (it needs a card on the
  Cloudflare account): the `BACKUPS` binding is commented out in `apps/server/wrangler.jsonc` and, without it, the
  cron only logs that the backup was skipped. To enable it: `pnpm --filter server exec wrangler r2 bucket create lla-backups`
  and uncomment `r2_buckets`.
