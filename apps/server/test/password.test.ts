import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../src/auth/password";

describe("password hashing", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const stored = await hashPassword("x", 1000);
    expect(await verifyPassword("x", stored)).toBe(true);
    expect(await verifyPassword("y", stored)).toBe(false);
  });

  it("uses the documented format and default iterations", async () => {
    const stored = await hashPassword("x");
    expect(stored.startsWith("pbkdf2$sha256$100000$")).toBe(true);
    expect(await verifyPassword("x", stored)).toBe(true);
    const parts = stored.split("$");
    expect(parts.slice(0, 3)).toEqual(["pbkdf2", "sha256", "100000"]);
    expect(parts).toHaveLength(5);
  });

  it("rejects malformed stored hashes", async () => {
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
});
