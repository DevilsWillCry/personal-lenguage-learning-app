export type Env = {
  DB: D1Database;
  BACKUPS?: R2Bucket;
  APP_PASSWORD_HASH: string;
  SESSION_SECRET: string;
  /**
   * Not read by the Worker: login verification uses the iteration count stored in APP_PASSWORD_HASH. Only
   * `pnpm hash-password` (and the tests) read it, to choose the count for a new hash.
   */
  PBKDF2_ITERATIONS?: string;
  /** Backup pages read per cron run, 1-6 (default 3). */
  BACKUP_PAGES_PER_RUN?: string;
};

export type { DB } from "./db/client";
