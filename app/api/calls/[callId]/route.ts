import { and, asc, eq, gt, ne, or } from "drizzle-orm";
import { getCurrentAccount, getPublicAvatarUrl } from "@/lib/auth";
import { parseIceServers } from "@/lib/communication";
import { getDb } from "@/lib/db";
import { calls, callSignals, users } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ callId: string }> }) {
  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para consultar la llamada." }, { status: 401 });
    const { callId } = await context.params;
    const [call] = await getDb().select().from(calls).where(eq(calls.id, callId)).limit(1);
    if (!call || call.callerId !== account.id && call.calleeId !== account.id) {
      return Response.json({ error: "No se encontró la llamada." }, { status: 404 });
    }
    const peerId = call.callerId === account.id ? call.calleeId : call.callerId;
    const [peer] = peerId ? await getDb().select({ id: users.id, name: users.name, avatar: users.avatarUrl })
      .from(users).where(eq(users.id, peerId)).limit(1) : [];
    const afterValue = Number(new URL(request.url).searchParams.get("after") ?? 0);
    const after = Number.isSafeInteger(afterValue) && afterValue > 0 ? afterValue : 0;
    const signals = await getDb().select({ id: callSignals.id, kind: callSignals.kind, payload: callSignals.payload })
      .from(callSignals).where(and(eq(callSignals.callId, callId), gt(callSignals.id, after),
        ne(callSignals.senderId, account.id),
        or(eq(callSignals.senderId, call.callerId ?? ""), eq(callSignals.senderId, call.calleeId ?? ""))))
      .orderBy(asc(callSignals.id)).limit(100);
    return Response.json({
      call: { id: call.id, kind: call.kind, status: call.status, startedAt: call.startedAt, conversationId: call.conversationId },
      peer: peer ? { id: peer.id, name: peer.name, avatarUrl: getPublicAvatarUrl(peer.id, peer.avatar) } : null,
      signals: signals.filter((signal) => signal.id > after).map(({ id, kind, payload }) => ({ id, kind, payload })),
      iceServers: parseIceServers(process.env.RTC_ICE_SERVERS),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudo consultar la llamada." }, { status: 503 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ callId: string }> }) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "La solicitud no es válida." }, { status: 400 });
  }
  const action = body && typeof body === "object" && !Array.isArray(body)
    ? (body as Record<string, unknown>).action : null;
  if (action !== "accept" && action !== "decline" && action !== "end") {
    return Response.json({ error: "La acción de llamada no es válida." }, { status: 400 });
  }

  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para gestionar la llamada." }, { status: 401 });
    const { callId } = await context.params;
    const [call] = await getDb().select().from(calls).where(eq(calls.id, callId)).limit(1);
    if (!call || call.callerId !== account.id && call.calleeId !== account.id) {
      return Response.json({ error: "No se encontró la llamada." }, { status: 404 });
    }
    if (action === "accept" || action === "decline") {
      if (call.calleeId !== account.id || call.status !== "ringing") {
        return Response.json({ error: "Esta llamada ya no está disponible." }, { status: 409 });
      }
      const [updated] = await getDb().update(calls).set({
        status: action === "accept" ? "active" : "declined",
        ...(action === "decline" ? { endedAt: new Date() } : {}),
      }).where(and(eq(calls.id, callId), eq(calls.calleeId, account.id), eq(calls.status, "ringing")))
        .returning({ status: calls.status });
      if (!updated) return Response.json({ error: "Esta llamada ya no está disponible." }, { status: 409 });
      if (action === "decline") await getDb().delete(callSignals).where(eq(callSignals.callId, callId));
      return Response.json({ status: updated.status }, { headers: { "Cache-Control": "no-store" } });
    }
    const [updated] = await getDb().update(calls).set({ status: "ended", endedAt: new Date() })
      .where(and(eq(calls.id, callId), or(eq(calls.callerId, account.id), eq(calls.calleeId, account.id))))
      .returning({ status: calls.status });
    await getDb().delete(callSignals).where(eq(callSignals.callId, callId));
    return Response.json({ status: updated?.status ?? "ended" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudo actualizar la llamada." }, { status: 503 });
  }
}