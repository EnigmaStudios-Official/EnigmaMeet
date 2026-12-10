import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, hashSessionToken, verifyPassword } from "../lib/auth-crypto.ts";

test("password hashes verify only the original password", async () => {
  const hash = await hashPassword("correct-horse-battery");

  assert.equal(await verifyPassword("correct-horse-battery", hash), true);
  assert.equal(await verifyPassword("another-password", hash), false);
});

test("password hashes use independent salts", async () => {
  const firstHash = await hashPassword("same-password");
  const secondHash = await hashPassword("same-password");

  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword("same-password", firstHash), true);
  assert.equal(await verifyPassword("same-password", secondHash), true);
});

test("malformed password hashes are rejected", async () => {
  assert.equal(await verifyPassword("password", "not-a-hash"), false);
  assert.equal(await verifyPassword("password", "scrypt$invalid$invalid"), false);
});

test("session token hashes are deterministic digests", () => {
  const token = "opaque-session-token";
  const hashed = hashSessionToken(token);

  assert.equal(hashed.length, 64);
  assert.equal(hashSessionToken(token), hashed);
  assert.notEqual(hashed, token);
});