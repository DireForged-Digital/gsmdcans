import type { ScheduleEvent } from "./event";

export type AgendaDay = { date: string; events: ScheduleEvent[] };

/** `started` is for events with no end time: we can't say whether they're still going. */
export type Progress = "upcoming" | "started" | "in progress" | "ended" | "cancelled";

/** With no event, it opens at the top of the day. */
export type OpeningPlace = { date: string; eventId?: string };

// Times are all in the same form, so comparing the text compares the times.

/** The latest year's events, by day and in time order. */
export function buildAgenda(events: ScheduleEvent[]): AgendaDay[] {
  const inOrder = [...events].sort(
    (a, b) => compare(a.startsAt, b.startsAt) || compare(a.title, b.title) || compare(a.id, b.id),
  );
  const latestYear = inOrder.at(-1)?.startsAt.slice(0, 4);

  const days: AgendaDay[] = [];
  for (const event of inOrder) {
    if (event.startsAt.slice(0, 4) !== latestYear) continue;
    const day = days.at(-1);
    if (day?.date === dateOf(event.startsAt)) day.events.push(event);
    else days.push({ date: dateOf(event.startsAt), events: [event] });
  }
  return days;
}

export function progressOf(event: ScheduleEvent, now: string): Progress {
  if (event.status === "cancelled") return "cancelled";
  if (now < event.startsAt) return "upcoming";
  if (event.endsAt !== undefined) return now < event.endsAt ? "in progress" : "ended";
  return dateOf(now) > dateOf(event.startsAt) ? "ended" : "started";
}

export function findNextEvent(days: AgendaDay[], now: string): ScheduleEvent | undefined {
  return findFirst(days, now, "upcoming");
}

export function findOpeningPlace(days: AgendaDay[], now: string): OpeningPlace | undefined {
  const [firstDay] = days;
  if (firstDay && dateOf(now) < firstDay.date) return { date: firstDay.date };

  const event = findFirst(days, now, "in progress") ?? findNextEvent(days, now);
  if (event) return { date: dateOf(event.startsAt), eventId: event.id };

  const lastDay = days.at(-1);
  return lastDay && { date: lastDay.date };
}

function findFirst(days: AgendaDay[], now: string, progress: Progress): ScheduleEvent | undefined {
  return days.flatMap(({ events }) => events).find((event) => progressOf(event, now) === progress);
}

function dateOf(time: string): string {
  return time.slice(0, "2027-11-16".length);
}

function compare(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
