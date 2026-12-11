export const MAX_AVATAR_BYTES = 1_000_000;

export type AvatarMimeType = "image/png" | "image/jpeg" | "image/webp";

export function getAvatarMimeType(bytes: Uint8Array): AvatarMimeType | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export function decodeAvatarDataUrl(value: string | null | undefined) {
  if (!value) return null;
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return null;

  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length === 0 || bytes.length > MAX_AVATAR_BYTES || bytes.toString("base64") !== match[2]) return null;
  const mimeType = getAvatarMimeType(bytes);
  if (mimeType !== match[1]) return null;
  return { mimeType, bytes };
}