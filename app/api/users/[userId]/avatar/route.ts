import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { decodeAvatarDataUrl } from "@/lib/profile";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ userId: string }> }) {
  const { userId } = await context.params;
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(userId)) return new Response(null, { status: 404 });

  try {
    const [account] = await getDb().select({ avatarUrl: users.avatarUrl }).from(users)
      .where(eq(users.id, userId)).limit(1);
    const avatar = decodeAvatarDataUrl(account?.avatarUrl);
    if (!avatar) return new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=60" } });

    const etag = `"${createHash("sha256").update(avatar.bytes).digest("hex")}"`;
    return new Response(avatar.bytes, {
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Type": avatar.mimeType,
        "Content-Length": String(avatar.bytes.length),
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "ETag": etag,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}