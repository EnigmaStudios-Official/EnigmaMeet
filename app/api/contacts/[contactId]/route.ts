import { and, eq } from "drizzle-orm";
import { getCurrentAccount } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { contacts } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function DELETE(_request: Request, context: { params: Promise<{ contactId: string }> }) {
  const account = await getCurrentAccount();
  if (!account) return Response.json({ error: "Inicia sesión para gestionar tus contactos." }, { status: 401 });
  const { contactId } = await context.params;
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(contactId)) {
    return Response.json({ error: "El contacto no es válido." }, { status: 400 });
  }
  try {
    await getDb().delete(contacts).where(and(eq(contacts.ownerId, account.id), eq(contacts.contactId, contactId)));
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "No se pudo eliminar el contacto." }, { status: 503 });
  }
}