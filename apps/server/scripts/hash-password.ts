// Usage: printf '%s' 'my password' | pnpm hash-password
// Reads the password from stdin (argv would leak into shell history) and
// prints the hash to stdout. Store it as the APP_PASSWORD_HASH secret.
import { DEFAULT_ITERATIONS, hashPassword, MIN_ITERATIONS, parseIterations } from "../src/auth/password";

async function main(): Promise<void> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  const pw = Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "");
  if (!pw) {
    console.error("Usage: printf '%s' 'my password' | pnpm hash-password");
    process.exit(1);
  }
  const iterations = parseIterations(process.env.PBKDF2_ITERATIONS);
  if (iterations === null) {
    console.error(`PBKDF2_ITERATIONS must be an integer >= ${MIN_ITERATIONS} (default ${DEFAULT_ITERATIONS})`);
    process.exit(1);
  }
  console.log(await hashPassword(pw, iterations));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
