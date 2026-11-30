export type Env = {
  DB: D1Database;
  BACKUPS?: R2Bucket;
  APP_PASSWORD_HASH: string;
  SESSION_SECRET: string;
  /** Overrides the PBKDF2 iteration count (used by tests / Task 3). */
  PBKDF2_ITERATIONS?: string;
};

/** Placeholder until the Drizzle client lands in Task 2. */
export type DB = unknown;
