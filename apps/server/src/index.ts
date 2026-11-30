import { createApp } from "./app";
import { runDaily } from "./backup/cron";
import type { Env } from "./env";

const app = createApp();

/** Daily cron (`0 3 * * *`): skill-estimate snapshot and the R2 backup. */
async function scheduled(controller: ScheduledController, env: Env, _ctx: ExecutionContext): Promise<void> {
  await runDaily(env, new Date(controller.scheduledTime));
}

export default { fetch: app.fetch, scheduled };
