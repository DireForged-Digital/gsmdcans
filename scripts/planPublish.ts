import { parseArgs } from "node:util";

import { parseEvent } from "../src/firebase/parseEvent.ts";
import { eventKinds, type ScheduleEvent } from "../src/schedule/event.ts";

export type StoredEvent = { id: string; data: unknown };

export type PublishPlan = {
  /** Reasons not to publish. If there are any, nothing gets written. */
  problems: string[];
  warnings: string[];
  added: ScheduleEvent[];
  changed: ScheduleEvent[];
};

export function readOptions(args: string[]): { path: string; dryRun: boolean } {
  const { values, positionals } = parseArgs({
    args,
    options: { "dry-run": { type: "boolean", default: false } },
    allowPositionals: true,
  });
  const [path] = positionals;
  if (!path || positionals.length > 1) throw new Error("Give one schedule file to publish");
  return { path, dryRun: values["dry-run"] };
}

/** The emulator keeps each project's data apart, so this has to be the project the app uses. */
export function readProjectId(fromEnv: string | undefined): string {
  if (fromEnv === "") throw new Error("EXPO_PUBLIC_FIREBASE_PROJECT_ID is blank in .env.local");
  return fromEnv ?? "demo-gsmdcans";
}

/** Compares a schedule file with what's stored, and decides what to write. */
export function planPublish(file: unknown, stored: StoredEvent[]): PublishPlan {
  const { events, problems } = readFile(file);
  if (problems.length > 0) return { problems, warnings: [], added: [], changed: [] };

  const storedById = new Map(stored.map(({ id, data }) => [id, data]));
  const added = events.filter(({ id }) => !storedById.has(id));
  const changed = events.filter(
    (event) => storedById.has(event.id) && !isSame(event, storedById.get(event.id)),
  );
  return { problems, warnings: findWarnings(events, stored), added, changed };
}

export function describePlan(plan: PublishPlan, { dryRun }: { dryRun: boolean }): string[] {
  const result = dryRun
    ? "Dry run, nothing published to the emulator"
    : "Published to the emulator";
  return [
    ...plan.warnings.map((warning) => `Warning: ${warning}`),
    ...plan.added.map(({ id }) => `New: ${id}`),
    ...plan.changed.map(({ id }) => `Changed: ${id}`),
    `${result}: ${plan.added.length} new, ${plan.changed.length} changed`,
  ];
}

function readFile(file: unknown): { events: ScheduleEvent[]; problems: string[] } {
  if (!Array.isArray(file) || file.length === 0) {
    return { events: [], problems: ["The file must be a list with at least one event"] };
  }

  const events: ScheduleEvent[] = [];
  const problems: string[] = [];
  const ids = new Set<string>();

  file.forEach((entry: unknown, index) => {
    const { id, ...data } = Object(entry);
    // The ID is also the event's web address, so it has to work in a link.
    if (typeof id !== "string" || !/^[a-z0-9-]+$/.test(id)) {
      const name = typeof id === "string" ? id : `Event ${index + 1}`;
      problems.push(`${name}: ID must be lowercase letters, numbers and dashes`);
      return;
    }

    if (ids.has(id)) problems.push(`${id}: ID is used more than once`);
    ids.add(id);

    const parsed = parseEvent(id, data);
    if ("problem" in parsed) {
      problems.push(`${id}: ${parsed.problem}`);
      return;
    }
    events.push(parsed.event);
    const mistake = findMistake(parsed.event, data);
    if (mistake) problems.push(`${id}: ${mistake}`);
  });

  const years = [...new Set(events.map(yearOf))].sort();
  if (years.length > 1) problems.push(`The file must cover one year, not ${years.join(" and ")}`);

  return { events, problems };
}

/** Finds what the app would accept, but a schedule file shouldn't have. */
function findMistake(event: ScheduleEvent, data: object): string | undefined {
  const unknownField = Object.keys(data).find((field) => !(field in event));
  if (unknownField) return `"${unknownField}" isn't a field`;
  if (!eventKinds.includes(event.kind)) {
    return `"${event.kind}" isn't a kind. Use ${eventKinds.join(", ")}`;
  }
  if (!event.id.startsWith(`${yearOf(event)}-`)) return `ID must start with ${yearOf(event)}-`;
  return undefined;
}

function findWarnings(events: ScheduleEvent[], stored: StoredEvent[]): string[] {
  const missingDetails = events.flatMap(({ id, location, endsAt }) => [
    ...(location === undefined ? [`${id}: no location`] : []),
    ...(endsAt === undefined ? [`${id}: no end time`] : []),
  ]);

  const ids = new Set(events.map(({ id }) => id));
  const years = new Set(events.map(yearOf));
  const leftOut = stored
    .filter(({ id }) => years.has(id.slice(0, 4)) && !ids.has(id))
    .map(({ id }) => `${id}: stored but not in the file. To remove it, publish it as cancelled`);

  return [...missingDetails, ...leftOut];
}

function yearOf({ startsAt }: ScheduleEvent): string {
  return startsAt.slice(0, 4);
}

function isSame(event: ScheduleEvent, storedData: unknown): boolean {
  const parsed = parseEvent(event.id, storedData);
  if ("problem" in parsed) return false;

  // Anyone can read a stored field the app doesn't use, so publishing again removes it.
  const hasUnknownField = Object.keys(Object(storedData)).some((field) => !(field in event));
  // parseEvent always gives the fields in the same order.
  return !hasUnknownField && JSON.stringify(parsed.event) === JSON.stringify(event);
}
