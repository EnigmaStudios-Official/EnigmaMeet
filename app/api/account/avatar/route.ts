import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { getCurrentAccount } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getAvatarMimeType, MAX_AVATAR_BYTES } from "@/lib/profile";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const account = await getCurrentAccount();
  if (!account) return Response.json({ error: "Inicia sesión para cambiar tu foto." }, { status: 401 });

  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > MAX_AVATAR_BYTES + 64_000) {
    return Response.json({ error: "La imagen no puede superar 1 MB." }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "No se pudo leer la imagen." }, { status: 400 });
  }

  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Selecciona una imagen PNG, JPEG o WebP." }, { status: 400 });
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return Response.json({ error: "La imagen no puede superar 1 MB." }, { status: 413 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const mimeType = getAvatarMimeType(bytes);
  if (!mimeType) return Response.json({ error: "Usa una imagen PNG, JPEG o WebP válida." }, { status: 415 });

  try {
    const avatar = `data:${mimeType};base64,${bytes.toString("base64")}`;
    await getDb().update(users).set({ avatarUrl: avatar }).where(eq(users.id, account.id));
    const version = createHash("sha256").update(avatar).digest("hex").slice(0, 12);
    return Response.json({ avatarUrl: `/api/users/${encodeURIComponent(account.id)}/avatar?v=${version}` }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "No se pudo guardar la foto. Inténtalo más tarde." }, { status: 503 });
  }
}