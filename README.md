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

- **Authoritative backups:** `pnpm backup:pull` downloads a full SQL dump of the remote D1 database to
  `backups/lla-YYYY-MM-DD.sql` (gitignored), and D1 Time Travel restores the database to any point in the last 7 days.
- **Settings → Export data** downloads `lla-export-YYYY-MM-DD.json` (all user tables; seed content is not included).
  **Import data** merges such a file into the database; it never deletes anything:
  - a row with the same id is overwritten by the version in the file; rows created after the export are kept;
  - a row that clashes with a different existing entry (same word, same card, ...) is skipped, except defaults
    such as the skill estimates a fresh database creates, which the imported rows replace; the profile is replaced;
  - rows whose parent is missing are skipped, so load the seed first (`pnpm seed` / `pnpm seed:remote`): user rows
    can point at seeded grammar topics, exercises and readings. The result reports imported and skipped rows.
- **Automatic copy:** a cron every 10 minutes from 03:00 to 03:50 UTC snapshots the skill estimates (once per day)
  and writes the export to R2 in chunks, a few pages per run, as `backups/YYYY-MM-DD/<table>-<n>.json`.
  `manifest.json` is written last and marks a complete set. Each run reads up to 6 pages of 500 rows (3,000 rows,
  current table first), so one night (6 runs) copies about 18,000 rows; a larger database takes several nights and the
  unfinished set is resumed the next night before a new one starts.
  The newest 14 complete sets are kept. The chunks are read over a period of time, so a set is not a point-in-time
  snapshot. **R2 is not enabled by default** (it needs a card on the Cloudflare account): the `BACKUPS` binding is
  commented out in `apps/server/wrangler.jsonc` and, without it, the cron only takes the snapshot. To enable it:
  `pnpm --filter server exec wrangler r2 bucket create lla-backups` and uncomment `r2_buckets`.
