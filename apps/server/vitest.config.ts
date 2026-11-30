import { fileURLToPath } from "node:url";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";
import { hashPassword } from "./src/auth/password";

export const TEST_PASSWORD = "correct horse";
const TEST_ITERATIONS = 1000;

export default defineConfig(async () => {
  const migrations = await readD1Migrations(fileURLToPath(new URL("./drizzle", import.meta.url)));
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: "./wrangler.jsonc" },
        miniflare: {
          // R2 is commented out in wrangler.jsonc (needs a card on the account); tests always get a bucket.
          r2Buckets: ["BACKUPS"],
          bindings: {
            TEST_MIGRATIONS: migrations,
            PBKDF2_ITERATIONS: String(TEST_ITERATIONS),
            APP_PASSWORD_HASH: await hashPassword(TEST_PASSWORD, TEST_ITERATIONS),
            SESSION_SECRET: "test-session-secret",
          },
        },
      }),
    ],
    test: { setupFiles: ["./test/apply-migrations.ts"] },
  };
});
