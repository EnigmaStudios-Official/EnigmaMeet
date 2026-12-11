import assert from "node:assert/strict";
import test from "node:test";
import { normalizeCalendarEvent } from "../lib/calendar.ts";

test("calendar events trim titles and accept a valid date, time, and type", () => {
  const startsAt = "2026-12-11T18:30:00.000Z";
  assert.deepEqual(normalizeCalendarEvent({
    title: "  Revisión del proyecto  ",
    startsAt,
    tag: "Presentación",
  }), {
    title: "Revisión del proyecto",
    startsAt: new Date(startsAt),
    tag: "Presentación",
  });
});

test("calendar events reject malformed or out-of-range data", () => {
  assert.equal(normalizeCalendarEvent(null), null);
  assert.equal(normalizeCalendarEvent({ title: " ", startsAt: "2026-12-11T18:30:00.000Z", tag: "Personal" }), null);
  assert.equal(normalizeCalendarEvent({ title: "x".repeat(181), startsAt: "2026-12-11T18:30:00.000Z", tag: "Personal" }), null);
  assert.equal(normalizeCalendarEvent({ title: "Evento", startsAt: "no-es-una-fecha", tag: "Personal" }), null);
  assert.equal(normalizeCalendarEvent({ title: "Evento", startsAt: "2026-12-11T18:30:00Z", tag: "Personal" }), null);
  assert.equal(normalizeCalendarEvent({ title: "Evento", startsAt: "2026-12-11T18:30:00.000Z", tag: "Otro" }), null);
});