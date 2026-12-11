import { randomUUID } from "node:crypto";
import { alias } from "drizzle-orm/pg-core";
import { and, desc, eq, gt } from "drizzle-orm";
import { getCurrentAccount, getPublicAvatarUrl } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { calls, contacts, conversationMembers, conversations, users } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function GET() {
  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para consultar llamadas." }, { status: 401 });
    const caller = alias(users, "incoming_call_caller");
    const incoming = await getDb().select({
      id: calls.id,
      kind: calls.kind,
      startedAt: calls.startedAt,
      callerId: caller.id,
      callerName: caller.name,
      callerAvatar: caller.avatarUrl,
    }).from(calls).innerJoin(caller, eq(calls.callerId, caller.id))
      .where(and(eq(calls.calleeId, account.id), eq(calls.status, "ringing"),
        gt(calls.startedAt, new Date(Date.now() - 60_000))))
      .orderBy(desc(calls.startedAt)).limit(5);
    return Response.json({ incomingCalls: incoming.map(({ callerAvatar, ...call }) => ({
      ...call,
      peer: { id: call.callerId, name: call.callerName, avatarUrl: getPublicAvatarUrl(call.callerId, callerAvatar) },
    })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudieron consultar las llamadas." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "La solicitud no es válida." }, { status: 400 });
  }
  const data = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  if (typeof data.contactId !== "string" || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(data.contactId) ||
      (data.kind !== "audio" && data.kind !== "video")) {
    return Response.json({ error: "Selecciona un contacto y el tipo de llamada." }, { status: 400 });
  }

  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para iniciar una llamada." }, { status: 401 });
    const db = getDb();
    const [savedContact] = await db.select({ id: contacts.contactId }).from(contacts)
      .where(and(eq(contacts.ownerId, account.id), eq(contacts.contactId, data.contactId))).limit(1);
    if (!savedContact) return Response.json({ error: "Guarda primero a esa persona en tus contactos." }, { status: 403 });

    const conversationId = randomUUID();
    const callId = randomUUID();
    await db.insert(conversations).values({ id: conversationId, isGroup: false });
    await db.insert(conversationMembers).values([
      { conversationId, userId: account.id },
      { conversationId, userId: savedContact.id },
    ]);
    await db.insert(calls).values({
      id: callId,
      conversationId,
      callerId: account.id,
      calleeId: savedContact.id,
      kind: data.kind,
      status: "ringing",
    });
    return Response.json({ callId }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudo iniciar la llamada." }, { status: 503 });
  }
}