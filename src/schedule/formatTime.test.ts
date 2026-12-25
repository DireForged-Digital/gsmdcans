import { renderHook } from "@testing-library/react-native";
import { useCalendars } from "expo-localization";
import fc from "fast-check";

import { formatDay, formatTime, useUses24HourClock } from "./formatTime";

jest.mock("expo-localization", () => ({ useCalendars: jest.fn() }));

test.each([
  ["2027-11-16T08:00", "8:00 AM", "08:00"],
  ["2027-11-16T13:00", "1:00 PM", "13:00"],
  ["2027-11-16T00:05", "12:05 AM", "00:05"],
  ["2027-11-16T12:00", "12:00 PM", "12:00"],
  ["2027-11-16T23:59", "11:59 PM", "23:59"],
  // Skipped by the clocks going forward in the venue's zone, and in most others in the US.
  ["2027-03-14T02:30", "2:30 AM", "02:30"],
])("SCH-24: %s is %s, or %s on a 24-hour device", (time, twelve, twentyFour) => {
  expect(formatTime(time, false)).toBe(twelve);
  expect(formatTime(time, true)).toBe(twentyFour);
});

test("a day has its weekday, month and number", () => {
  expect(formatDay("2027-11-16")).toBe("Tuesday, November 16");
  expect(formatDay("2027-11-13")).toBe("Saturday, November 13");
});

test("the day is right for any date, wherever the device is", () => {
  const min = new Date("2026-01-01T00:00:00Z");
  const max = new Date("2099-12-31T00:00:00Z");
  fc.assert(
    fc.property(fc.date({ min, max, noInvalidDate: true }), (date) => {
      expect(formatDay(date.toISOString().slice(0, "2027-11-16".length))).toMatch(
        new RegExp(` ${date.getUTCDate()}$`),
      );
    }),
  );
});

describe("the device's setting", () => {
  test.each([
    ["24-hour", true, true],
    ["12-hour", false, false],
    ["SCH-25: a browser that doesn't say", null, false],
  ])("%s", async (_, uses24hourClock, expected) => {
    jest
      .mocked(useCalendars)
      .mockReturnValue([{ calendar: null, timeZone: null, uses24hourClock, firstWeekday: null }]);

    const { result } = await renderHook(() => useUses24HourClock());

    expect(result.current).toBe(expected);
  });
});
