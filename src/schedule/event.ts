/** One event on the schedule. Dates and times are the venue's, such as `2027-11-16T08:00`. */
export type ScheduleEvent = {
  /** Starts with the year, such as `2027-rally`. Never changes, because results point to it. */
  id: string;
  title: string;
  /** `conformation`, `working`, `special`, `social` or `setup`. Any other text is allowed, so older apps still show new kinds. */
  kind: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  judge?: string;
  description?: string;
  status: "scheduled" | "cancelled";
};
