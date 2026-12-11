import { randomUUID } from "node:crypto";
import { asc } from "drizzle-orm";
import { getCurrentAccount } from "@/lib/auth";
import { normalizeCalendarEvent } from "@/lib/calendar";
import { getDb } from "@/lib/db";
import { events } from "@/lib/db/schema";

export const runtime = "nodejs";

function serializeEvent(event: typeof events.$inferSelect) {
  return {
    id: event.id,
    title: event.title,
    tag: event.description ?? "Reunión de equipo",
    startsAt: event.startsAt.toISOString(),
  };
}

export async function GET() {
  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para ver los eventos." }, { status: 401 });
    const result = await getDb().select().from(events).orderBy(asc(events.startsAt));
    return Response.json({ events: result.map(serializeEvent) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudieron cargar los eventos." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "La solicitud no es válida." }, { status: 400 });
  }
  const event = normalizeCalendarEvent(body);
  if (!event) return Response.json({ error: "Revisa el nombre, fecha, hora y tipo del evento." }, { status: 400 });

  try {
    const account = await getCurrentAccount();
    if (!account) return Response.json({ error: "Inicia sesión para crear eventos." }, { status: 401 });
    const [created] = await getDb().insert(events).values({
      id: randomUUID(),
      title: event.title,
      description: event.tag,
      startsAt: event.startsAt,
      endsAt: new Date(event.startsAt.getTime() + 60 * 60 * 1000),
      createdBy: account.id,
    }).returning();
    return Response.json({ event: serializeEvent(created) }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "No se pudo guardar el evento." }, { status: 503 });
  }
}