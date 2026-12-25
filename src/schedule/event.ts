/** The kinds of event we publish. */
export const eventKinds = ["conformation", "working", "special", "social", "setup"];

/** One event on the schedule. Dates and times are the venue's, such as `2027-11-16T08:00`. */
export type ScheduleEvent = {
  /** Starts with the year, such as `2027-rally`. Never changes, because results point to it. */
  id: string;
  title: string;
  /** One of `eventKinds`, or any other text, so older apps still show new kinds. */
  kind: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  judge?: string;
  description?: string;
  status: "scheduled" | "cancelled";
};
