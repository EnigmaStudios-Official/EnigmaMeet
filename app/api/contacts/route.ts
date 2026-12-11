import { asc, eq } from "drizzle-orm";
import { getCurrentAccount, getPublicAvatarUrl } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { contacts, users } from "@/lib/db/schema";
import { normalizeContactEmail } from "@/lib/communication";

export const runtime = "nodejs";

export async function GET() {
  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para ver tus contactos." }, { status: 401 });
    const result = await getDb().select({
      id: users.id,
      name: users.name,
      email: users.email,
      avatar: users.avatarUrl,
      createdAt: contacts.createdAt,
    }).from(contacts).innerJoin(users, eq(contacts.contactId, users.id))
      .where(eq(contacts.ownerId, account.id)).orderBy(asc(users.name));
    return Response.json({ contacts: result.map(({ avatar, ...contact }) => ({
      ...contact,
      avatarUrl: getPublicAvatarUrl(contact.id, avatar),
    })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudieron cargar los contactos." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "La solicitud no es válida." }, { status: 400 });
  }
  const email = normalizeContactEmail(body && typeof body === "object" && !Array.isArray(body)
    ? (body as Record<string, unknown>).email : null);
  if (!email) return Response.json({ error: "Escribe un correo electrónico válido." }, { status: 400 });

  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para guardar contactos." }, { status: 401 });
    const db = getDb();
    const [contact] = await db.select({ id: users.id, name: users.name, email: users.email, avatar: users.avatarUrl })
      .from(users).where(eq(users.email, email)).limit(1);
    if (!contact) return Response.json({ error: "No se encontró una cuenta con ese correo." }, { status: 404 });
    if (contact.id === account.id) return Response.json({ error: "No puedes guardarte como contacto." }, { status: 400 });
    await db.insert(contacts).values({ ownerId: account.id, contactId: contact.id }).onConflictDoNothing();
    return Response.json({ contact: {
      id: contact.id,
      name: contact.name,
      email: contact.email,
      avatarUrl: getPublicAvatarUrl(contact.id, contact.avatar),
    } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudo guardar el contacto." }, { status: 503 });
  }
}