# Language Learning App

Personal English-learning web app. Cloudflare Workers + D1 + Hono API serving a Vite React SPA (pnpm monorepo).

- `apps/server`: Hono Worker (API, D1, cron)
- `apps/web`: Vite + React SPA
- `packages/shared`: shared types

## Local development

```sh
pnpm install
cp apps/server/.dev.vars.example apps/server/.dev.vars   # then set APP_PASSWORD_HASH and SESSION_SECRET
pnpm --filter server exec wrangler d1 migrations apply lla --local
pnpm seed     # load grammar/exercise/reading seed data into the local D1
pnpm dev      # vite (web) + wrangler dev (api), /api proxied
pnpm test     # all workspaces
```

Generate `APP_PASSWORD_HASH` with `pnpm hash-password` (it reads the password from stdin).

## Deploy to Cloudflare

All `wrangler` commands run inside `apps/server` (where `wrangler.jsonc` lives), hence `pnpm --filter server exec`.
Do the steps in this order.

1. Log in: `pnpm dlx wrangler login`.
2. Create the database: `pnpm --filter server exec wrangler d1 create lla`, then copy the printed `database_id`
   into `apps/server/wrangler.jsonc` (replace `"local"`).
3. Apply **all** D1 migrations to the remote database:
   `pnpm --filter server exec wrangler d1 migrations apply lla --remote`.
   Repeat this before **every** deploy: the grammar accuracy query uses `INDEXED BY` and fails hard without
   migration `0003`.
4. Load the seed content: `pnpm seed:remote`.
5. Set the password hash. Run `pnpm hash-password` and type the password at the prompt (it is read from stdin, so it
   stays out of your shell history; do not pipe it from `echo`). Then
   `pnpm --filter server exec wrangler secret put APP_PASSWORD_HASH` and paste the printed hash.
6. Set the session secret, 32+ random bytes: run `openssl rand -base64 48` and paste the result into
   `pnpm --filter server exec wrangler secret put SESSION_SECRET`.
7. Optional, automatic R2 backups (needs a payment card on the Cloudflare account):
   `pnpm --filter server exec wrangler r2 bucket create lla-backups`, then uncomment the `r2_buckets` line
   (binding `BACKUPS`) in `apps/server/wrangler.jsonc`. The cron `*/10 3 * * *` then writes chunked backups. These are
   a convenience: `pnpm backup:pull` and D1 Time Travel are the authoritative full backups (see below).
8. Deploy: `pnpm run deploy` (builds the web app, then runs `wrangler deploy`). Use `pnpm run deploy`, not
   `pnpm deploy`: the latter is a different, built-in pnpm command.
9. Open `https://<worker>.<account>.workers.dev` (wrangler prints the URL) and log in. In Chrome or Safari use
   "Install app" / "Add to Home Screen" to install the PWA. For an Android package, enter the public URL at
   https://www.pwabuilder.com and generate the package.

The service worker precaches the app shell only; `/api/*` is never cached, and while offline the app shows a banner.

## Updating

```sh
pnpm --filter server exec wrangler d1 migrations apply lla --remote   # always first
pnpm run deploy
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
- **Automatic copy:** a cron every 10 minutes from 03:00 to 03:50 UTC runs the daily steps once per local day
  (skill-estimate snapshot; deletes review idempotency keys and login attempts older than 30 days, up to 1,000 rows of
  each per night) and writes the export to R2 in chunks, a few pages per run, as
  `backups/YYYY-MM-DD/<table>-<n>.json`. `manifest.json` is written last and marks a complete set. Each run reads up to
  3 pages of 500 rows (1,500 rows, current table first), so one night (6 runs) copies about 9,000 rows; a larger
  database takes several nights and the unfinished set is resumed the next night before a new one starts. The page
  count can be raised to at most 6 per run (3,000 rows per run, about 18,000 per night) with the `BACKUP_PAGES_PER_RUN`
  variable (see "Free plan CPU limit" below).
  The newest 14 complete sets are kept. The chunks are read over a period of time, so a set is not a point-in-time
  snapshot. **R2 is not enabled by default** (it needs a card on the Cloudflare account): the `BACKUPS` binding is
  commented out in `apps/server/wrangler.jsonc` and, without it, the cron only takes the snapshot. To enable it:
  `pnpm --filter server exec wrangler r2 bucket create lla-backups` and uncomment `r2_buckets`.

## Free plan CPU limit

The Workers free plan allows about 10 ms of CPU per request and per cron run. Two steps are the heaviest; check them
with `pnpm --filter server exec wrangler tail` (look for `exceededCpu` / "Worker exceeded CPU time limit").

- **Login:** the password check runs PBKDF2-SHA256 with the iteration count stored inside `APP_PASSWORD_HASH`
  (format `pbkdf2$sha256$<iterations>$<salt>$<hash>`; default 100000). If logins hit the CPU limit, lower it by
  generating a **new hash**: `PBKDF2_ITERATIONS=50000 pnpm hash-password` (accepted range: 10000 or more), then
  `pnpm --filter server exec wrangler secret put APP_PASSWORD_HASH` with the printed value. `PBKDF2_ITERATIONS` is
  only read by `pnpm hash-password`; setting it on the Worker changes nothing, because verification always uses the
  count embedded in the stored hash. Fewer iterations make a leaked hash cheaper to brute-force, so lower it only as
  far as needed and keep a long password.
- **Backup cron:** each run reads `BACKUP_PAGES_PER_RUN` pages (integer 1-6, default 3; an invalid value falls back
  to 3 with a warning in the logs). Raise it for a faster nightly copy if the runs stay within the limit, or lower it
  if they do not, e.g. in `apps/server/wrangler.jsonc`: `"vars": { "BACKUP_PAGES_PER_RUN": "6" }`, then deploy. A run
  never makes more than 15 D1 queries (6 for the daily steps, 9 for the backup step).

