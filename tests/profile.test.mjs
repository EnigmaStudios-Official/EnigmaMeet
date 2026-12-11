import assert from "node:assert/strict";
import test from "node:test";
import { decodeAvatarDataUrl, getAvatarMimeType, MAX_AVATAR_BYTES } from "../lib/profile.ts";
import { validateProfileUpdate } from "../lib/profile-validation.ts";

const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test("avatar upload accepts supported image signatures and rejects other formats", () => {
  assert.equal(getAvatarMimeType(pngHeader), "image/png");
  assert.equal(getAvatarMimeType(Buffer.from([0xff, 0xd8, 0xff, 0x00])), "image/jpeg");
  assert.equal(getAvatarMimeType(Buffer.from("RIFF0000WEBP")), "image/webp");
  assert.equal(getAvatarMimeType(Buffer.from("<svg></svg>")), null);
});

test("stored avatar data is decoded only when format, signature and size match", () => {
  const dataUrl = `data:image/png;base64,${pngHeader.toString("base64")}`;
  assert.deepEqual(decodeAvatarDataUrl(dataUrl)?.bytes, pngHeader);
  assert.equal(decodeAvatarDataUrl(dataUrl.replace("image/png", "image/jpeg")), null);
  assert.equal(decodeAvatarDataUrl("data:image/svg+xml;base64,PHN2Zz4="), null);
  assert.equal(MAX_AVATAR_BYTES, 1_000_000);
});

test("profile updates normalize identity fields and require the current password for password changes", () => {
  assert.deepEqual(validateProfileUpdate({ name: "  Ada Lovelace ", email: " ADA@EXAMPLE.COM " }), {
    ok: true,
    value: { name: "Ada Lovelace", email: "ada@example.com" },
  });
  assert.equal(validateProfileUpdate({ name: "Ada", email: "ada@example.com", newPassword: "a-secure-password" }).ok, false);
  assert.equal(validateProfileUpdate({
    name: "Ada", email: "ada@example.com", currentPassword: "old-password", newPassword: "short",
  }).ok, false);
  assert.equal(validateProfileUpdate({
    name: "Ada", email: "ada@example.com", currentPassword: "old-password", newPassword: "a-secure-password",
  }).ok, true);
});