import example from "../schedule.example.json";
import { describePlan, planPublish, readOptions, readProjectId } from "./planPublish";

const rally = {
  id: "2027-rally",
  title: "Rally",
  kind: "working",
  startsAt: "2027-11-16T08:00",
  endsAt: "2027-11-16T11:00",
  location: "Ring 1",
  status: "scheduled",
};
const herding = { ...rally, id: "2027-herding", title: "Herding" };

function stored({ id, ...data }: { id: string; [field: string]: unknown }) {
  return { id, data };
}

describe("what it publishes", () => {
  test("new events, and ones that changed, but not ones that are the same", () => {
    const plan = planPublish(
      [rally, herding, { ...rally, id: "2027-draft" }],
      [stored(rally), stored({ ...herding, title: "Old title" })],
    );

    expect(plan).toEqual({
      problems: [],
      warnings: [],
      added: [{ ...rally, id: "2027-draft" }],
      changed: [herding],
    });
  });

  test("an event that lost a detail counts as changed", () => {
    const { location, ...noLocation } = rally;

    expect(planPublish([noLocation], [stored(rally)]).changed).toEqual([noLocation]);
    expect(location).toBe("Ring 1");
  });

  test("an event stored with an extra field counts as changed, so the field gets removed", () => {
    expect(planPublish([rally], [stored({ ...rally, phone: "555-0100" })]).changed).toEqual([
      rally,
    ]);
  });

  test("an event that's stored wrong gets replaced", () => {
    expect(planPublish([rally], [{ id: rally.id, data: { title: 5 } }]).changed).toEqual([rally]);
  });

  test("the example file has no problems", () => {
    expect(planPublish(example, []).problems).toEqual([]);
    expect(planPublish(example, []).added).toHaveLength(example.length);
  });
});

describe("what it refuses, publishing nothing", () => {
  test.each([
    ["no start time", { ...rally, startsAt: undefined }, "2027-rally: startsAt"],
    ["an end before its start", { ...rally, endsAt: "2027-11-16T07:00" }, "2027-rally: endsAt"],
    ["a misspelled field", { ...rally, locaton: "Ring 2" }, '2027-rally: "locaton"'],
    ["a misspelled kind", { ...rally, kind: "socail" }, '2027-rally: "socail"'],
    ["another year in its ID", { ...rally, id: "2026-rally" }, "2026-rally: ID"],
    ["no year in its ID", { ...rally, id: "rally" }, "rally: ID"],
    ["an ID that can't go in a link", { ...rally, id: "2027-rally/1" }, "2027-rally/1: ID"],
    ["no ID", { ...rally, id: undefined }, "Event 2: ID"],
    ["no fields", "Rally", "Event 2: "],
  ])("an event with %s", (_, wrong, message) => {
    const plan = planPublish([herding, wrong], []);

    expect(plan.problems).toEqual([expect.stringContaining(message)]);
    expect(plan.added).toEqual([]);
    expect(plan.changed).toEqual([]);
  });

  test("every bad event is listed, not only the first", () => {
    const plan = planPublish(
      [
        { ...rally, title: "" },
        { ...herding, status: "maybe" },
      ],
      [],
    );

    expect(plan.problems).toEqual([
      expect.stringContaining("2027-rally: title"),
      expect.stringContaining("2027-herding: status"),
    ]);
  });

  test("two events with the same ID", () => {
    expect(planPublish([rally, { ...herding, id: rally.id }], []).problems).toEqual([
      expect.stringContaining("2027-rally: ID"),
    ]);
  });

  test("a file with more than one year", () => {
    const nextYear = {
      ...rally,
      id: "2028-rally",
      startsAt: "2028-11-16T08:00",
      endsAt: undefined,
    };

    expect(planPublish([rally, nextYear], []).problems).toEqual([
      expect.stringMatching(/2027.*2028/),
    ]);
  });

  test.each([[[]], [{}], [null], ["Rally"]])("a file that isn't a list of events: %p", (file) => {
    expect(planPublish(file, []).problems).toHaveLength(1);
  });
});

describe("what it warns about, and still publishes", () => {
  test("no location or end time", () => {
    const plan = planPublish([{ ...rally, location: undefined, endsAt: undefined }], []);

    expect(plan.warnings).toEqual(["2027-rally: no location", "2027-rally: no end time"]);
    expect(plan.added).toHaveLength(1);
  });

  test("an event from this year that's stored but not in the file", () => {
    const lastYear = { ...rally, id: "2026-rally", startsAt: "2026-11-16T08:00" };

    expect(planPublish([rally], [stored(herding), stored(lastYear)]).warnings).toEqual([
      expect.stringContaining("2027-herding: "),
    ]);
  });
});

describe("what it tells the developer", () => {
  const plan = planPublish(
    [{ ...rally, location: undefined }, herding],
    [stored({ ...herding, title: "Old title" })],
  );

  test("each warning and event, then a count", () => {
    expect(describePlan(plan, { dryRun: false })).toEqual([
      "Warning: 2027-rally: no location",
      "New: 2027-rally",
      "Changed: 2027-herding",
      "Published to the emulator: 1 new, 1 changed",
    ]);
  });

  test("that a dry run published nothing", () => {
    expect(describePlan(plan, { dryRun: true }).at(-1)).toBe(
      "Dry run, nothing published to the emulator: 1 new, 1 changed",
    );
  });
});

describe("the options it takes", () => {
  test("one file, and maybe --dry-run", () => {
    expect(readOptions(["schedule.json"])).toEqual({ path: "schedule.json", dryRun: false });
    expect(readOptions(["schedule.json", "--dry-run"])).toEqual({
      path: "schedule.json",
      dryRun: true,
    });
  });

  test.each([
    ["no file", []],
    ["two files", ["a.json", "b.json"]],
    ["a misspelled option", ["a.json", "--dryrun"]],
    ["--live, which isn't set up yet", ["a.json", "--live"]],
  ])("refuses %s", (_, args) => {
    expect(() => readOptions(args)).toThrow();
  });
});

describe("the project it publishes to", () => {
  test("is the app's, or a made-up one without .env.local", () => {
    expect(readProjectId("the-apps-project")).toBe("the-apps-project");
    expect(readProjectId(undefined)).toBe("demo-gsmdcans");
  });

  test("can't be blank, because the app wouldn't find the events", () => {
    expect(() => readProjectId("")).toThrow("EXPO_PUBLIC_FIREBASE_PROJECT_ID");
  });
});
