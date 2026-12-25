import fc from "fast-check";

import { buildAgenda, findNextEvent, findOpeningPlace, progressOf } from "./agenda";
import type { ScheduleEvent } from "./event";

function event(title: string, startsAt: string, more: Partial<ScheduleEvent> = {}): ScheduleEvent {
  const id = `${startsAt.slice(0, 4)}-${title.toLowerCase().replaceAll(" ", "-")}`;
  return { id, title, kind: "working", startsAt, status: "scheduled", ...more };
}

const setup = event("Setup", "2027-11-13T08:00", { endsAt: "2027-11-13T17:00" });
const herding = event("Herding", "2027-11-16T08:00", { endsAt: "2027-11-16T15:00" });
const rally = event("Rally", "2027-11-16T08:00", { endsAt: "2027-11-16T11:00" });
const puppyMatch = event("Puppy Match", "2027-11-17T13:00", { endsAt: "2027-11-17T15:00" });
const banquet = event("Banquet", "2027-11-20T18:30", { endsAt: "2027-11-20T21:00" });
const week = buildAgenda([banquet, rally, puppyMatch, setup, herding]);

describe("the list", () => {
  test("groups events by day, in time order, and by title when they start together", () => {
    const late = event("Draft", "2027-11-16T12:00");

    expect(buildAgenda([puppyMatch, late, rally, herding])).toEqual([
      { date: "2027-11-16", events: [herding, rally, late] },
      { date: "2027-11-17", events: [puppyMatch] },
    ]);
  });

  test("shows only the latest year", () => {
    const nextYear = event("Rally", "2028-11-14T08:00");

    expect(buildAgenda([rally, nextYear, herding])).toEqual([
      { date: "2028-11-14", events: [nextYear] },
    ]);
  });

  test("is empty with no events", () => {
    expect(buildAgenda([])).toEqual([]);
  });

  test("puts an event that ends after midnight on the day it starts", () => {
    const party = event("Party", "2027-11-16T20:00", { endsAt: "2027-11-17T00:30" });

    expect(buildAgenda([party])).toEqual([{ date: "2027-11-16", events: [party] }]);
  });
});

describe("whether an event is on", () => {
  test.each([
    ["2027-11-16T07:59", "upcoming"],
    ["2027-11-16T08:00", "in progress"],
    ["2027-11-16T10:59", "in progress"],
    ["2027-11-16T11:00", "ended"],
  ])("with an end time, at %s: %s", (now, expected) => {
    expect(progressOf(rally, now)).toBe(expected);
  });

  test.each([
    ["2027-11-16T07:59", "upcoming"],
    ["2027-11-16T12:00", "started"],
    ["2027-11-16T23:59", "started"],
    ["2027-11-17T00:00", "ended"],
  ])("with no end time, at %s: %s", (now, expected) => {
    expect(progressOf({ ...rally, endsAt: undefined }, now)).toBe(expected);
  });

  test.each(["2027-11-16T07:00", "2027-11-16T09:30", "2027-11-18T09:00"])(
    "cancelled, whatever the time: %s",
    (now) => {
      expect(progressOf({ ...rally, status: "cancelled" }, now)).toBe("cancelled");
    },
  );
});

describe("the next event", () => {
  test("is the first that hasn't started", () => {
    expect(findNextEvent(week, "2027-11-16T09:30")).toEqual(puppyMatch);
    expect(findNextEvent(week, "2027-11-16T07:59")).toEqual(herding);
  });

  test("is never a cancelled one", () => {
    const days = buildAgenda([rally, { ...puppyMatch, status: "cancelled" }, banquet]);

    expect(findNextEvent(days, "2027-11-16T12:00")).toEqual(banquet);
  });

  test("is nothing after the last one starts", () => {
    expect(findNextEvent(week, "2027-11-20T18:30")).toBeUndefined();
  });
});

describe("where it opens", () => {
  test.each([
    ["before the Specialty: the first day", "2027-10-01T09:00", { date: "2027-11-13" }],
    [
      "early on the first day: the next event",
      "2027-11-13T06:00",
      { date: "2027-11-13", eventId: setup.id },
    ],
    [
      "with two in progress: the first of them",
      "2027-11-16T09:30",
      { date: "2027-11-16", eventId: herding.id },
    ],
    [
      "with the first over: the one still in progress",
      "2027-11-16T12:00",
      { date: "2027-11-16", eventId: herding.id },
    ],
    [
      "in the evening: tomorrow's first event",
      "2027-11-16T22:00",
      { date: "2027-11-17", eventId: puppyMatch.id },
    ],
    [
      "on a day with no events: the next event",
      "2027-11-18T09:00",
      { date: "2027-11-20", eventId: banquet.id },
    ],
    ["after the Specialty: the last day", "2027-11-21T09:00", { date: "2027-11-20" }],
  ])("%s", (_, now, expected) => {
    expect(findOpeningPlace(week, now)).toEqual(expected);
  });

  test("before the Specialty, even if the first event is cancelled: the first day", () => {
    const days = buildAgenda([{ ...setup, status: "cancelled" }, rally]);

    expect(findOpeningPlace(days, "2027-10-01T09:00")).toEqual({ date: "2027-11-13" });
  });

  test("past midnight, with last night's event still on: that event", () => {
    const party = event("Party", "2027-11-16T20:00", { endsAt: "2027-11-17T00:30" });

    expect(findOpeningPlace(buildAgenda([party, puppyMatch]), "2027-11-17T00:15")).toEqual({
      date: "2027-11-16",
      eventId: party.id,
    });
  });

  test("with no events: nowhere", () => {
    expect(findOpeningPlace([], "2027-11-16T09:30")).toBeUndefined();
  });
});

describe("for any schedule", () => {
  const time = fc
    .date({
      min: new Date("2026-01-01T00:00:00Z"),
      max: new Date("2028-12-31T23:59:00Z"),
      noInvalidDate: true,
    })
    .map((date) => date.toISOString().slice(0, "2027-11-16T08:00".length));
  const anyEvent = fc
    .record({
      id: fc.uuid(),
      title: fc.string({ minLength: 1 }),
      times: fc.uniqueArray(time, { minLength: 2, maxLength: 2 }).map((times) => times.sort()),
      hasEnd: fc.boolean(),
      status: fc.constantFrom<ScheduleEvent["status"]>("scheduled", "cancelled"),
    })
    .map(({ id, title, times, hasEnd, status }): ScheduleEvent => {
      const [startsAt = "", endsAt] = times;
      return { id, title, kind: "special", startsAt, endsAt: hasEnd ? endsAt : undefined, status };
    });
  const anyEvents = fc.uniqueArray(anyEvent, { selector: ({ id }) => id });

  test("the list has every event of the latest year once, in order, on its own day", () => {
    fc.assert(
      fc.property(anyEvents, (events) => {
        const days = buildAgenda(events);
        const listed = days.flatMap((day) => day.events);
        const latest = events
          .map(({ startsAt }) => startsAt.slice(0, 4))
          .sort()
          .at(-1);

        const expected = events.filter(({ startsAt }) => startsAt.startsWith(`${latest}`));
        expect(new Set(listed)).toEqual(new Set(expected));
        expect(listed).toHaveLength(expected.length);
        const starts = listed.map(({ startsAt }) => startsAt);
        expect(starts).toEqual([...starts].sort());
        const dates = days.map(({ date }) => date);
        expect(dates).toEqual([...new Set(dates)].sort());
        for (const day of days) {
          expect(day.events.every(({ startsAt }) => startsAt.startsWith(day.date))).toBe(true);
        }
      }),
    );
  });

  test("the order events arrive in makes no difference", () => {
    fc.assert(
      fc.property(anyEvents, (events) => {
        expect(buildAgenda([...events].reverse())).toEqual(buildAgenda(events));
      }),
    );
  });

  test("it opens somewhere in the list, and never at a cancelled or ended event", () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(anyEvent, { minLength: 1, selector: ({ id }) => id }),
        time,
        (events, now) => {
          const days = buildAgenda(events);
          const place = findOpeningPlace(days, now);
          const day = days.find(({ date }) => date === place?.date);

          expect(day).toBeDefined();
          if (place?.eventId === undefined) return;
          const opened = day?.events.find(({ id }) => id === place.eventId);
          expect(opened).toBeDefined();
          if (opened) expect(["upcoming", "in progress"]).toContain(progressOf(opened, now));
        },
      ),
    );
  });
});
