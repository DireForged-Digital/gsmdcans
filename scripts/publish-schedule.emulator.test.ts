import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, doc, getDocs, setDoc } from "firebase/firestore";

const { id: rallyId, ...rally } = {
  id: "2027-rally",
  title: "Rally",
  kind: "working",
  startsAt: "2027-11-16T08:00",
  endsAt: "2027-11-16T11:00",
  location: "Ring 1",
  status: "scheduled",
};
const herding = { ...rally, title: "Herding" };

let env: RulesTestEnvironment;
let folder: string;

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-gsmdcans" });
  folder = mkdtempSync(join(tmpdir(), "schedule-"));
});

beforeEach(async () => {
  await env.clearFirestore();
});

afterAll(async () => {
  rmSync(folder, { recursive: true });
  await env.cleanup();
});

function publish(events: unknown, ...options: string[]) {
  const file = join(folder, "schedule.json");
  writeFileSync(file, typeof events === "string" ? events : JSON.stringify(events));
  const run = spawnSync("node", ["scripts/publish-schedule.mts", file, ...options], {
    encoding: "utf8",
  });
  return { ok: run.status === 0, output: run.stdout + run.stderr };
}

async function store(events: Record<string, object>) {
  await env.withSecurityRulesDisabled(async (admin) => {
    for (const [id, data] of Object.entries(events)) {
      await setDoc(doc(admin.firestore(), "events", id), data);
    }
  });
}

/** What the app would read. */
async function storedEvents() {
  const snapshot = await getDocs(collection(env.unauthenticatedContext().firestore(), "events"));
  return Object.fromEntries(snapshot.docs.map((event) => [event.id, event.data()]));
}

test("SCH-38: publishes a valid file to the emulator", async () => {
  const { ok, output } = publish([
    { id: rallyId, ...rally },
    { id: "2027-herding", ...herding },
  ]);

  expect(output).toContain("emulator");
  expect(ok).toBe(true);
  expect(await storedEvents()).toEqual({ "2027-rally": rally, "2027-herding": herding });
});

test.each([
  ["no start time", { startsAt: undefined }, "startsAt"],
  ["an end before its start", { endsAt: "2027-11-16T07:00" }, "endsAt"],
])("SCH-39: stores nothing if an event has %s", async (_, wrong, field) => {
  const { ok, output } = publish([
    { id: "2027-herding", ...herding },
    { id: rallyId, ...rally, ...wrong },
  ]);

  expect(ok).toBe(false);
  expect(output).toMatch(new RegExp(`2027-rally: ${field}`));
  expect(await storedEvents()).toEqual({});
});

test("SCH-40: a dry run lists new and changed events, and stores nothing", async () => {
  await store({ "2027-rally": rally });

  const { ok, output } = publish(
    [
      { id: rallyId, ...rally, startsAt: "2027-11-16T09:00" },
      { id: "2027-herding", ...herding },
    ],
    "--dry-run",
  );

  expect(ok).toBe(true);
  expect(output).toMatch(/new.*2027-herding/i);
  expect(output).toMatch(/changed.*2027-rally/i);
  expect(await storedEvents()).toEqual({ "2027-rally": rally });
});

test("SCH-41: stores an event with no location or end time, and warns", async () => {
  const { location, endsAt, ...draft } = rally;

  const { ok, output } = publish([{ id: rallyId, ...draft }]);

  expect(ok).toBe(true);
  expect(output).toContain("2027-rally: no location");
  expect(output).toContain("2027-rally: no end time");
  expect(await storedEvents()).toEqual({ "2027-rally": draft });
  expect([location, endsAt]).toEqual(["Ring 1", "2027-11-16T11:00"]);
});

test("SCH-42: keeps an event that's no longer in the file, and warns", async () => {
  await store({ "2027-herding": herding });

  const { ok, output } = publish([{ id: rallyId, ...rally }]);

  expect(ok).toBe(true);
  expect(output).toContain("2027-herding");
  expect(await storedEvents()).toEqual({ "2027-rally": rally, "2027-herding": herding });
});

test.each([
  ["mixes years", "2028-rally", "2028-11-16T08:00"],
  ["has an ID from another year", "2028-rally", "2027-11-16T08:00"],
])("SCH-43: stores nothing if a file %s", async (_, id, startsAt) => {
  const { ok, output } = publish([
    { id: "2027-herding", ...herding },
    { id, ...rally, startsAt, endsAt: undefined },
  ]);

  expect(ok).toBe(false);
  expect(output).toContain("2028");
  expect(await storedEvents()).toEqual({});
});

test("SCH-44: publishing one year leaves another alone", async () => {
  await store({ "2027-rally": rally });
  const next = { ...rally, startsAt: "2028-11-16T08:00", endsAt: "2028-11-16T11:00" };

  const { ok, output } = publish([{ id: "2028-rally", ...next }]);

  expect(ok).toBe(true);
  expect(output).not.toContain("2027-rally");
  expect(await storedEvents()).toEqual({ "2027-rally": rally, "2028-rally": next });
});

test("a field that isn't part of an event is removed", async () => {
  await store({ "2027-rally": { ...rally, phone: "555-0100" } });

  publish([{ id: rallyId, ...rally }]);

  expect(await storedEvents()).toEqual({ "2027-rally": rally });
});

test("a detail removed from the file is removed from the event", async () => {
  await store({ "2027-rally": { ...rally, judge: "Example Judge" } });

  publish([{ id: rallyId, ...rally }]);

  expect(await storedEvents()).toEqual({ "2027-rally": rally });
});

test.each([
  ["a file that isn't JSON", "not JSON", []],
  ["an option it doesn't know", [], ["--dryrun"]],
  ["--live, which isn't set up yet", [{ id: rallyId, ...rally }], ["--live"]],
])("stores nothing when given %s", async (_, events, options) => {
  const { ok, output } = publish(events, ...options);

  expect(ok).toBe(false);
  expect(output).not.toMatch(/\n\s+at /);
  expect(await storedEvents()).toEqual({});
});
