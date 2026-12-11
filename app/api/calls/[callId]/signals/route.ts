import { and, eq } from "drizzle-orm";
import { getCurrentAccount } from "@/lib/auth";
import { validateCallSignal, type CallSignalType } from "@/lib/communication";
import { getDb } from "@/lib/db";
import { calls, callSignals } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ callId: string }> }) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "La señal de llamada no es válida." }, { status: 400 });
  }
  const data = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  if (!validateCallSignal(data.kind, data.payload)) {
    return Response.json({ error: "La señal de llamada no es válida." }, { status: 400 });
  }

  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para continuar la llamada." }, { status: 401 });
    const { callId } = await context.params;
    const [call] = await getDb().select({ callerId: calls.callerId, calleeId: calls.calleeId, status: calls.status })
      .from(calls).where(eq(calls.id, callId)).limit(1);
    if (!call || call.callerId !== account.id && call.calleeId !== account.id) {
      return Response.json({ error: "No se encontró la llamada." }, { status: 404 });
    }
    if (call.status !== "active") return Response.json({ error: "La llamada todavía no está activa." }, { status: 409 });
    if (data.kind === "offer" && call.callerId !== account.id || data.kind === "answer" && call.calleeId !== account.id) {
      return Response.json({ error: "No puedes enviar esta señal de llamada." }, { status: 403 });
    }
    const [signal] = await getDb().insert(callSignals).values({
      callId,
      senderId: account.id,
      kind: data.kind as CallSignalType,
      payload: data.payload,
    }).returning({ id: callSignals.id });
    return Response.json({ id: signal.id }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudo transmitir la señal de llamada." }, { status: 503 });
  }
}