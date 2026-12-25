import { useCalendars } from "expo-localization";

/** The time of day, such as `1:00 PM` or `13:00`. */
export function formatTime(venueTime: string, uses24HourClock: boolean): string {
  return (uses24HourClock ? twentyFourHour : twelveHour).format(asUtc(venueTime));
}

/** A day's header, such as `Tuesday, November 16`. */
export function formatDay(date: string): string {
  return weekdayAndDate.format(asUtc(`${date}T00:00`));
}

/** The device's setting. 12-hour if a browser doesn't say. */
export function useUses24HourClock(): boolean {
  const [calendar] = useCalendars();
  return calendar.uses24hourClock ?? false;
}

// Venue times are read and shown as UTC, so the device's time zone can't change them.
const timeZone = "UTC";
const twelveHour = new Intl.DateTimeFormat("en-US", {
  timeZone,
  hour: "numeric",
  minute: "2-digit",
  hourCycle: "h12",
});
const twentyFourHour = new Intl.DateTimeFormat("en-US", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const weekdayAndDate = new Intl.DateTimeFormat("en-US", {
  timeZone,
  weekday: "long",
  month: "long",
  day: "numeric",
});

function asUtc(venueTime: string): Date {
  return new Date(`${venueTime}:00Z`);
}
