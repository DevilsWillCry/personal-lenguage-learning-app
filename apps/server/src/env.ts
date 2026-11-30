export type Env = {
  DB: D1Database;
  BACKUPS?: R2Bucket;
  APP_PASSWORD_HASH: string;
  SESSION_SECRET: string;
  /** Overrides the PBKDF2 iteration count (used by tests / Task 3). */
  PBKDF2_ITERATIONS?: string;
};

export type { DB } from "./db/client";
