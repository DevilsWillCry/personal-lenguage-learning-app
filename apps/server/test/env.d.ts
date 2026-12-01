import type { D1Migration } from "@cloudflare/vitest-plugin";

declare global {
  namespace Cloudflare {
    interface Env {
      DB: D1Database;
      TEST_MIGRATIONS: D1Migration[];
      APP_PASSWORD_HASH: string;
      SESSION_SECRET: string;
      PBKDF2_ITERATIONS?: string;
      BACKUP_PAGES_PER_RUN?: string;
      BACKUPS: R2Bucket;
    }
  }
}
