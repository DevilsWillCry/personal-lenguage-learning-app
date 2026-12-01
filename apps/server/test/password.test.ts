import { describe, expect, it } from "vitest";
import { hashPassword, parseIterations, verifyPassword } from "../src/auth/password";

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

describe("hash-password iterations (PBKDF2_ITERATIONS)", () => {
  it("defaults to 100000 and accepts lower counts down to 10000", () => {
    expect(parseIterations(undefined)).toBe(100_000);
    expect(parseIterations("50000")).toBe(50_000);
    expect(parseIterations("10000")).toBe(10_000);
    for (const bad of ["9999", "abc", "1e3x", "50000.5", ""]) expect(parseIterations(bad)).toBeNull();
  });

  it("stores the count in the hash, so verification ignores the current setting", async () => {
    const stored = await hashPassword("pw", 10_000);
    expect(stored.split("$")[2]).toBe("10000");
    expect(await verifyPassword("pw", stored)).toBe(true);
  });
});
