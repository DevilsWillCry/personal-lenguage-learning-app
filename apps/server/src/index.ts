import { createApp } from "./app";
import type { Env } from "./env";

const app = createApp();

// No-op until the backup/cron job lands in Task 14.
async function scheduled(
  _controller: ScheduledController,
  _env: Env,
  _ctx: ExecutionContext,
): Promise<void> {}

export default { fetch: app.fetch, scheduled };
