const eventTags = new Set(["Reunión de equipo", "Trabajo concentrado", "Presentación", "Personal"]);

export function normalizeCalendarEvent(value: unknown): { title: string; startsAt: Date; tag: string } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const event = value as Record<string, unknown>;
  if (typeof event.title !== "string" || typeof event.startsAt !== "string" || typeof event.tag !== "string") return null;

  const title = event.title.trim();
  const startsAt = new Date(event.startsAt);
  if (!title || title.length > 180 || Number.isNaN(startsAt.getTime()) || startsAt.toISOString() !== event.startsAt ||
      !eventTags.has(event.tag)) return null;
  return { title, startsAt, tag: event.tag };
}