import type { ScheduleEvent } from "../schedule/event";

export type ParsedEvent = { event: ScheduleEvent } | { problem: string };

const venueTimeRule = "must be a real date and time, such as 2027-11-16T08:00";

/**
 * Checks an event's shape, for the app and the publishing script.
 * Gives the first problem it finds, so a log or the script can say what's wrong.
 */
export function parseEvent(id: string, data: unknown): ParsedEvent {
  if (!isRecord(data)) return { problem: "isn't a set of fields" };

  const { title, kind, startsAt, endsAt, location, judge, description, status } = data;

  if (!isText(title)) return { problem: "title must be text" };
  if (!isText(kind)) return { problem: "kind must be text" };
  if (!isVenueTime(startsAt)) return { problem: `startsAt ${venueTimeRule}` };
  if (endsAt !== undefined && !isVenueTime(endsAt)) return { problem: `endsAt ${venueTimeRule}` };
  // Both are in the same form, so comparing the text compares the times.
  if (endsAt !== undefined && endsAt <= startsAt) {
    return { problem: "endsAt must be after startsAt" };
  }
  if (location !== undefined && !isText(location)) return { problem: "location must be text" };
  if (judge !== undefined && !isText(judge)) return { problem: "judge must be text" };
  if (description !== undefined && !isText(description)) {
    return { problem: "description must be text" };
  }
  if (status !== "scheduled" && status !== "cancelled") {
    return { problem: 'status must be "scheduled" or "cancelled"' };
  }

  return { event: { id, title, kind, startsAt, endsAt, location, judge, description, status } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isVenueTime(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;

  // An impossible date is either invalid or rolls over, such as February 30 to March 2.
  const date = new Date(`${value}:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
