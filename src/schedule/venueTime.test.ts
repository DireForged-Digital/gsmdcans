import { toVenueTime } from "./venueTime";

// The venue is 5 hours behind UTC in winter and 4 in summer.
test.each([
  ["during the Specialty", "2027-11-16T14:30:00Z", "2027-11-16T09:30"],
  [
    "the evening before, when it's already the next day in UTC",
    "2027-11-16T03:00:00Z",
    "2027-11-15T22:00",
  ],
  ["midnight", "2027-11-16T05:00:00Z", "2027-11-16T00:00"],
  ["summer", "2027-07-01T12:00:00Z", "2027-07-01T08:00"],
  ["the minute before the clocks go back", "2027-11-07T05:59:00Z", "2027-11-07T01:59"],
  ["the minute the clocks go back", "2027-11-07T06:00:00Z", "2027-11-07T01:00"],
])("gives the venue's time: %s", (_, now, expected) => {
  expect(toVenueTime(new Date(now))).toBe(expected);
});
