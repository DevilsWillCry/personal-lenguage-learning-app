// Usage: pnpm hash-password <password>   (or: printf 'pw' | pnpm hash-password)
// Prints the hash to stdout. Store it as the APP_PASSWORD_HASH secret.
// Plain .mjs (no TS runner needed); format must match src/auth/password.ts.
const iterations = Number(process.env.PBKDF2_ITERATIONS ?? 100000);

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "");
}

const pw = process.argv[2] ?? (process.stdin.isTTY ? "" : await readStdin());
if (!pw) {
  console.error("Usage: pnpm hash-password <password>");
  process.exit(1);
}

const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
const b64 = (u8) => Buffer.from(u8).toString("base64");
console.log(`pbkdf2$sha256$${iterations}$${b64(salt)}$${b64(new Uint8Array(bits))}`);
