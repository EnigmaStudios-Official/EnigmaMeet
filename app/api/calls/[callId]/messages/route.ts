import { desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getCurrentAccount, getPublicAvatarUrl } from "@/lib/auth";
import { normalizeCallMessage } from "@/lib/communication";
import { getDb } from "@/lib/db";
import { calls, messages, users } from "@/lib/db/schema";

export const runtime = "nodejs";

async function getCallForAccount(callId: string, accountId: string) {
  const [call] = await getDb().select({
    conversationId: calls.conversationId,
    callerId: calls.callerId,
    calleeId: calls.calleeId,
    status: calls.status,
  }).from(calls).where(eq(calls.id, callId)).limit(1);
  if (!call || call.callerId !== accountId && call.calleeId !== accountId || !call.conversationId) return null;
  return call;
}

export async function GET(_request: Request, context: { params: Promise<{ callId: string }> }) {
  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para leer el chat." }, { status: 401 });
    const { callId } = await context.params;
    const call = await getCallForAccount(callId, account.id);
    if (!call) return Response.json({ error: "No se encontró la llamada." }, { status: 404 });
    const result = await getDb().select({
      id: messages.id,
      body: messages.body,
      createdAt: messages.createdAt,
      senderId: users.id,
      senderName: users.name,
      senderAvatar: users.avatarUrl,
    }).from(messages).innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.conversationId, call.conversationId!)).orderBy(desc(messages.createdAt)).limit(100);
    return Response.json({ messages: result.reverse().map(({ senderAvatar, ...message }) => ({
      ...message,
      sender: { id: message.senderId, name: message.senderName, avatarUrl: getPublicAvatarUrl(message.senderId, senderAvatar) },
    })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudo cargar el chat de la llamada." }, { status: 503 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ callId: string }> }) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "El mensaje no es válido." }, { status: 400 });
  }
  const text = normalizeCallMessage(body && typeof body === "object" && !Array.isArray(body)
    ? (body as Record<string, unknown>).body : null);
  if (!text) return Response.json({ error: "Escribe un mensaje de hasta 2000 caracteres." }, { status: 400 });

  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para enviar mensajes." }, { status: 401 });
    const { callId } = await context.params;
    const call = await getCallForAccount(callId, account.id);
    if (!call || call.status !== "active") return Response.json({ error: "El chat solo está disponible durante la llamada." }, { status: 409 });
    const [message] = await getDb().insert(messages).values({
      id: randomUUID(),
      conversationId: call.conversationId!,
      senderId: account.id,
      body: text,
    }).returning({ id: messages.id, body: messages.body, createdAt: messages.createdAt });
    return Response.json({ message: {
      ...message,
      senderId: account.id,
      senderName: account.name,
      sender: { id: account.id, name: account.name, avatarUrl: account.avatarUrl },
    } },
      { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudo enviar el mensaje." }, { status: 503 });
  }
}