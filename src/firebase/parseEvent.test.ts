import fc from "fast-check";

import { parseEvent } from "./parseEvent";

const rally = {
  title: "Rally",
  kind: "working",
  startsAt: "2027-11-16T08:00",
  status: "scheduled",
};
const everyDetail = {
  ...rally,
  endsAt: "2027-11-16T11:00",
  location: "Ring 1",
  judge: "Example Judge",
  description: "Bring your own water.",
};

describe("accepts", () => {
  test.each([
    ["only the required fields", rally],
    ["every field", everyDetail],
    ["a cancelled event", { ...rally, status: "cancelled" }],
    ["a kind the app doesn't know", { ...rally, kind: "parade" }],
    ["an event that ends the next day", { ...rally, endsAt: "2027-11-17T00:30" }],
    ["a leap day", { ...rally, startsAt: "2028-02-29T08:00" }],
  ])("%s", (_, data) => {
    expect(parseEvent("2027-rally", data)).toEqual({ event: { id: "2027-rally", ...data } });
  });

  test("fields it doesn't know, and leaves them out", () => {
    expect(parseEvent("2027-rally", { ...rally, id: "other", color: "red" })).toEqual({
      event: { id: "2027-rally", ...rally },
    });
  });
});

describe("rejects, and names the field", () => {
  test.each(["title", "kind", "startsAt", "status"])("no %s", (field) => {
    expect(parseEvent("2027-rally", { ...rally, [field]: undefined })).toEqual({
      problem: expect.stringContaining(field),
    });
  });

  test.each(["title", "kind", "location", "judge", "description"])(
    "%s that's blank or not text",
    (field) => {
      for (const wrong of ["", "  ", 5, null, ["Rally"]]) {
        expect(parseEvent("2027-rally", { ...everyDetail, [field]: wrong })).toEqual({
          problem: expect.stringContaining(field),
        });
      }
    },
  );

  test.each([
    ["a day that doesn't exist", "2027-02-30T08:00"],
    ["a leap day in the wrong year", "2027-02-29T08:00"],
    ["a month that doesn't exist", "2027-13-01T08:00"],
    ["an hour that doesn't exist", "2027-11-16T24:00"],
    ["a minute that doesn't exist", "2027-11-16T08:60"],
    ["no time", "2027-11-16"],
    ["seconds", "2027-11-16T08:00:00"],
    ["a time zone", "2027-11-16T08:00Z"],
    ["12-hour time", "2027-11-16 8:00 AM"],
    ["not text", 1826352000000],
    ["a second line", "2027-11-16T08:00\n"],
  ])("a date with %s", (_, wrong) => {
    expect(parseEvent("2027-rally", { ...rally, startsAt: wrong })).toEqual({
      problem: expect.stringContaining("startsAt"),
    });
    expect(parseEvent("2027-rally", { ...rally, endsAt: wrong })).toEqual({
      problem: expect.stringContaining("endsAt"),
    });
  });

  test.each([
    ["before it starts", "2027-11-16T07:59"],
    ["when it starts", "2027-11-16T08:00"],
  ])("an event that ends %s", (_, endsAt) => {
    expect(parseEvent("2027-rally", { ...rally, endsAt })).toEqual({
      problem: expect.stringContaining("endsAt"),
    });
  });

  test("a status that isn't scheduled or cancelled", () => {
    expect(parseEvent("2027-rally", { ...rally, status: "delayed" })).toEqual({
      problem: expect.stringContaining("status"),
    });
  });

  test.each([[null], [undefined], ["Rally"], [5], [[]]])(
    "data that isn't a set of fields: %p",
    (data) => {
      expect(parseEvent("2027-rally", data)).toHaveProperty("problem");
    },
  );
});

describe("whatever it's given", () => {
  test("never throws, and gives an event or a problem", () => {
    fc.assert(
      fc.property(fc.string(), fc.anything(), (id, data) => {
        const result = parseEvent(id, data);
        expect("event" in result || result.problem.length > 0).toBe(true);
      }),
    );
  });

  test("never throws when any one field is wrong", () => {
    fc.assert(
      fc.property(fc.constantFrom(...Object.keys(everyDetail)), fc.anything(), (field, value) => {
        expect(() => parseEvent("2027-rally", { ...everyDetail, [field]: value })).not.toThrow();
      }),
    );
  });

  test("accepts every real date and time", () => {
    const min = new Date("2000-01-01T00:00:00Z");
    const max = new Date("2099-12-31T23:59:00Z");
    fc.assert(
      fc.property(fc.date({ min, max, noInvalidDate: true }), (date) => {
        const startsAt = date.toISOString().slice(0, "2027-11-16T08:00".length);
        expect(parseEvent("2027-rally", { ...rally, startsAt })).toEqual({
          event: { id: "2027-rally", ...rally, startsAt },
        });
      }),
    );
  });
});
