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
