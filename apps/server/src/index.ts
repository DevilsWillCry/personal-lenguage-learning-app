import { createApp } from "./app";
import { runDaily } from "./backup/cron";
import type { Env } from "./env";

const app = createApp();

/** Nightly cron (every 10 min, 03:00-03:50 UTC): skill-estimate snapshot (once per local day) and one chunk of the R2 backup. */
async function scheduled(controller: ScheduledController, env: Env, _ctx: ExecutionContext): Promise<void> {
  await runDaily(env, new Date(controller.scheduledTime));
}

export default { fetch: app.fetch, scheduled };
