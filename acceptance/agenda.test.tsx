import { act, fireEvent, screen, within } from "@testing-library/react-native";
import { useCalendars } from "expo-localization";
import { renderRouter } from "expo-router/testing-library";
import {
  AccessibilityInfo,
  AppState,
  type AppStateStatus,
  Platform,
  ScrollView,
  StyleSheet,
  useColorScheme,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { watchEvents } from "../src/firebase/events";
import type { Snapshot } from "../src/firebase/snapshot";
import { palettes } from "../src/theme/colors";

// Each test is named after its row in spec/ACCEPTANCE-schedule.md.

jest.mock("../src/firebase/events", () => ({ watchEvents: jest.fn() }));
jest.mock("react-native-safe-area-context", () => {
  const actual = jest.requireActual("react-native-safe-area-context");
  return { ...actual, useSafeAreaInsets: jest.fn(actual.useSafeAreaInsets) };
});
jest.mock("expo-localization", () => ({ useCalendars: jest.fn() }));

type Doc = Snapshot["docs"][number];

function doc(id: string, title: string, startsAt: string, more: object = {}): Doc {
  return { id, data: { title, startsAt, status: "scheduled", ...more } };
}

const setup = doc("2027-setup", "Show Site Setup", "2027-11-13T08:00", {
  endsAt: "2027-11-13T17:00",
  location: "Main Building",
});
const rally = doc("2027-rally", "Rally", "2027-11-16T08:00", {
  endsAt: "2027-11-16T11:00",
  location: "Ring 1",
});
const herding = doc("2027-herding", "Herding", "2027-11-16T08:00", {
  endsAt: "2027-11-16T15:00",
  location: "Field 2",
});
const puppyMatch = doc("2027-puppy-match", "Puppy Match", "2027-11-16T13:00", {
  endsAt: "2027-11-16T15:00",
});
const seminar = doc("2027-seminar", "Health Seminar", "2027-11-17T13:00");
const banquet = doc("2027-banquet", "Awards Banquet", "2027-11-19T18:30");
const week = [setup, rally, puppyMatch, seminar, banquet];

function change({ id, data }: Doc, more: object): Doc {
  return { id, data: { ...Object(data), ...more } };
}

// Firestore: sends what the test tells it to.
let watcher: Parameters<typeof watchEvents>;
async function load(docs: Doc[], { fromCache = false } = {}) {
  await act(async () => watcher[0]({ docs, fromCache }));
  await fireEvent(screen.getByTestId("agenda"), "contentSizeChange", 390, 2000);
  await wait(0.5); // Opening partway down takes a few frames.
}
async function fail() {
  await act(async () => watcher[1](new Error("denied")));
}

/** Sets the clock to a time at the venue. It's on Eastern Standard Time that week. */
function setVenueTime(time: string) {
  jest.setSystemTime(new Date(`${time}:00-05:00`));
}
async function wait(seconds: number) {
  await act(async () => jest.advanceTimersByTime(seconds * 1000));
}

async function openApp(docs?: Doc[], time = "2027-11-16T09:30") {
  setVenueTime(time);
  await renderRouter("./src/app", { initialUrl: "/" });
  if (docs) await load(docs);
}

const cards = () => screen.getAllByRole("group").map((card) => card.props.accessibilityLabel);
const card = (title: string) => within(screen.getByLabelText(new RegExp(title)));

// Jest has no layout, so this gives each card a made-up place: 100 apart, with 40-high day headers.
const headerHeight = 40;
const topOf = (title: string) =>
  200 + 100 * cards().findIndex((label: string) => label.includes(title));
const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");
const listenToApp = jest.spyOn(AppState, "addEventListener");
const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");

beforeAll(() => {
  Object.defineProperties(View.prototype, {
    offsetTop: {
      get() {
        const { accessibilityLabel } = this.props;
        return accessibilityLabel ? topOf(accessibilityLabel) : 0;
      },
    },
    offsetHeight: { get: () => headerHeight },
  });
});

let logged: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  logged = jest.spyOn(console, "warn").mockImplementation(() => {});
  scrollTo.mockClear();
  announce.mockClear();
  jest.mocked(useColorScheme).mockReturnValue("light");
  use24HourClock(false);
  jest.mocked(useSafeAreaInsets).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  jest.mocked(watchEvents).mockImplementation((...args) => {
    watcher = args;
    return () => {};
  });
});

afterEach(() => {
  logged.mockRestore();
  jest.useRealTimers();
});

function use24HourClock(uses24hourClock: boolean | null) {
  jest
    .mocked(useCalendars)
    .mockReturnValue([{ calendar: null, timeZone: null, firstWeekday: null, uses24hourClock }]);
}

describe("agenda", () => {
  test("SCH-01: events are grouped by day, in time order, with time, title and location", async () => {
    await openApp([puppyMatch, seminar, rally]);

    expect(screen.getByRole("heading", { name: "Tuesday, November 16" })).toBeOnTheScreen();
    expect(screen.getByRole("heading", { name: "Wednesday, November 17" })).toBeOnTheScreen();
    expect(cards()).toEqual([
      expect.stringContaining("Rally"),
      expect.stringContaining("Puppy Match"),
      expect.stringContaining("Health Seminar"),
    ]);
    expect(card("Rally").getByText("8:00 AM")).toBeOnTheScreen();
    expect(card("Rally").getByText("Ring 1")).toBeOnTheScreen();
  });

  test("SCH-02: events at the same time each get their own row", async () => {
    await openApp([rally, herding]);

    expect(cards()).toHaveLength(2);
  });

  test("SCH-03: overlapping events are both in progress", async () => {
    await openApp([rally, herding], "2027-11-16T09:30");

    expect(card("Rally").getByText("In progress")).toBeOnTheScreen();
    expect(card("Herding").getByText("In progress")).toBeOnTheScreen();
  });

  test("SCH-04: in progress starts and ends on the minute", async () => {
    await openApp([rally], "2027-11-16T08:00");
    expect(card("Rally").getByText("In progress")).toBeOnTheScreen();

    setVenueTime("2027-11-16T11:00");
    await wait(60);
    expect(card("Rally").getByText("Ended")).toBeOnTheScreen();
    expect(screen.queryByText("In progress")).not.toBeOnTheScreen();
  });

  test("SCH-05: past events stay in the list, marked as ended", async () => {
    await openApp([rally, puppyMatch], "2027-11-16T12:00");

    expect(card("Rally").getByText("Ended")).toBeOnTheScreen();
  });

  test("SCH-06: an event with no end time has no label until the next day", async () => {
    const parking = doc("2027-parking", "RV Parking", "2027-11-16T08:00");
    await openApp([parking, seminar], "2027-11-16T12:00");
    expect(card("RV Parking").queryByText(/In progress|Ended/)).not.toBeOnTheScreen();

    setVenueTime("2027-11-17T08:00");
    await wait(60);
    expect(card("RV Parking").getByText("Ended")).toBeOnTheScreen();
  });

  test("SCH-07: a cancelled event stays in place and is never in progress", async () => {
    await openApp([change(rally, { status: "cancelled" }), puppyMatch], "2027-11-16T09:30");

    expect(cards()[0]).toContain("Rally");
    expect(card("Rally").getByText("Cancelled")).toBeOnTheScreen();
    expect(card("Rally").queryByText("In progress")).not.toBeOnTheScreen();
  });

  test("SCH-08: an event with a detail this version doesn't know shows like any other", async () => {
    await openApp([change(rally, { parking: "Lot B" })]);

    expect(card("Rally").getByText("8:00 AM")).toBeOnTheScreen();
  });

  test("SCH-09: only the latest year shows", async () => {
    await openApp([rally, doc("2028-rally", "Next Rally", "2028-11-14T08:00")]);

    expect(cards()).toEqual([expect.stringContaining("Next Rally")]);
  });
});

describe("where the agenda opens", () => {
  /** Below the day header, which stays at the top. */
  const placeOf = (title: string) => ({ y: topOf(title) - headerHeight, animated: false });

  test("SCH-10: before the Specialty, at the first day", async () => {
    await openApp(week, "2027-10-01T09:00");

    expect(scrollTo).not.toHaveBeenCalled();
  });

  test("SCH-11: at the first event in progress", async () => {
    await openApp(week, "2027-11-16T09:30");

    expect(scrollTo).toHaveBeenLastCalledWith(placeOf("Rally"));
  });

  test("SCH-12: at the next event when nothing is on, skipping cancelled ones", async () => {
    const lunch = doc("2027-lunch", "Lunch", "2027-11-16T12:00", { status: "cancelled" });
    await openApp([...week, lunch], "2027-11-16T11:30");

    expect(scrollTo).toHaveBeenLastCalledWith(placeOf("Puppy Match"));
  });

  test("SCH-13: at tomorrow's first event once today is over", async () => {
    await openApp(week, "2027-11-16T22:00");

    expect(scrollTo).toHaveBeenLastCalledWith(placeOf("Health Seminar"));
  });

  test("SCH-14: after the Specialty, at the last day", async () => {
    await openApp(week, "2027-11-20T09:00");

    expect(scrollTo).toHaveBeenLastCalledWith(placeOf("Awards Banquet"));
  });
});

describe("staying current", () => {
  test("SCH-15: an event that starts says so within a minute, and the list doesn't move", async () => {
    await openApp(week, "2027-11-16T07:59");
    expect(card("Rally").queryByText("In progress")).not.toBeOnTheScreen();
    scrollTo.mockClear();

    await wait(60);

    expect(card("Rally").getByText("In progress")).toBeOnTheScreen();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test("SCH-16: coming back to the app updates it right away", async () => {
    await openApp(week, "2027-11-16T09:00");

    setVenueTime("2027-11-16T11:30");
    const comeBack = listenToApp.mock.calls.flatMap(([type, listener]) =>
      type === "change" ? [listener] : [],
    );
    const active: AppStateStatus = "active";
    await act(async () => comeBack.forEach((listener) => listener(active)));

    expect(card("Rally").getByText("Ended")).toBeOnTheScreen();
  });

  test("a published change shows by itself, and the list doesn't jump back", async () => {
    await openApp(week);
    scrollTo.mockClear();

    await load([...week.filter((event) => event !== rally), change(rally, { title: "Rally Two" })]);

    expect(card("Rally Two").getByText("8:00 AM")).toBeOnTheScreen();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("times", () => {
  test("SCH-23: a device on Pacific time shows the venue's times, and names the zone", async () => {
    // `pnpm test` runs with the device on Pacific time.
    expect(new Date("2027-11-16T12:00:00Z").getHours()).toBe(4);

    await openApp([rally], "2027-11-16T09:30");

    expect(card("Rally").getByText("8:00 AM")).toBeOnTheScreen();
    expect(card("Rally").getByText("In progress")).toBeOnTheScreen();
    expect(screen.getByText("All times Eastern")).toBeOnTheScreen();
  });

  test("SCH-24: times follow the device's 24-hour setting", async () => {
    use24HourClock(true);
    await openApp([puppyMatch]);

    expect(card("Puppy Match").getByText("13:00")).toBeOnTheScreen();
  });

  test("SCH-25: 12-hour when a browser doesn't say", async () => {
    use24HourClock(null);
    await openApp([puppyMatch]);

    expect(card("Puppy Match").getByText("1:00 PM")).toBeOnTheScreen();
  });
});

describe("loading, offline and errors", () => {
  const offlineNote = /You're offline/;

  test("SCH-26: a loading message at first", async () => {
    await openApp();

    expect(screen.getByText("Loading the schedule…")).toBeOnTheScreen();
  });

  test("SCH-27 and SCH-28: offline, the schedule stays, with a note", async () => {
    await openApp();
    await load(week, { fromCache: true });
    await wait(3);

    expect(cards()).toHaveLength(week.length);
    expect(screen.getByText(offlineNote)).toBeOnTheScreen();

    await load(week);
    expect(screen.queryByText(offlineNote)).not.toBeOnTheScreen();
  });

  test("SCH-29: never loaded and offline, it asks for a connection, then loads by itself", async () => {
    await openApp();
    await load([], { fromCache: true });
    await wait(3);
    expect(screen.getByText("Connect to the internet to see the schedule")).toBeOnTheScreen();

    await load(week);
    expect(cards()).toHaveLength(week.length);
  });

  test("SCH-30: nothing published", async () => {
    await openApp([]);

    expect(screen.getByText("The schedule isn't posted yet")).toBeOnTheScreen();
  });

  test("SCH-31: a failure says what to do, and trying again loads it", async () => {
    await openApp();
    await fail();
    expect(screen.getByText("We couldn't load the schedule")).toBeOnTheScreen();
    expect(screen.getByText("Check your connection, then try again.")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Try Again" }));
    expect(screen.getByText("Loading the schedule…")).toBeOnTheScreen();

    scrollTo.mockClear();
    await load(week);
    expect(cards()).toHaveLength(week.length);
    expect(scrollTo).toHaveBeenCalled(); // Opens at what's on now, like the first time.
  });

  test("SCH-32: an event stored wrong is left out, and the rest show", async () => {
    await openApp([...week, change(herding, { startsAt: "Tuesday" })]);

    expect(cards()).toHaveLength(week.length);
  });
});

describe("looks and accessibility", () => {
  test("SCH-33: it turns dark when the device does", async () => {
    await openApp([puppyMatch]);
    const background = () => StyleSheet.flatten(screen.getByRole("group").props.style);
    expect(background()).toMatchObject({ backgroundColor: palettes.light.card });

    jest.mocked(useColorScheme).mockReturnValue("dark");
    await load([puppyMatch]);
    expect(background()).toMatchObject({ backgroundColor: palettes.dark.card });
  });

  test("SCH-34: a row reads as one sentence, with its status", async () => {
    await openApp([rally], "2027-11-16T09:30");

    // Phones put a narrow space before AM, and \s matches either.
    expect(cards()).toEqual([expect.stringMatching(/^8:00\sAM, Rally, In progress, Ring 1$/)]);
    expect(screen.getByRole("group")).toHaveProp("accessible", true);
  });

  test("SCH-34: loading and errors are announced", async () => {
    await openApp();
    expect(announce).toHaveBeenLastCalledWith(expect.stringContaining("Loading the schedule"));

    await fail();
    expect(announce).toHaveBeenLastCalledWith(
      expect.stringMatching(/couldn't load the schedule.*try again/),
    );
  });

  test("SCH-34: it says once when the schedule has loaded, and stays silent for updates", async () => {
    await openApp();
    announce.mockClear();

    await load([rally]);
    expect(announce.mock.calls).toEqual([["Schedule loaded"]]);

    await load([change(rally, { startsAt: "2027-11-16T10:00" })]);
    expect(announce).toHaveBeenCalledTimes(1);
  });

  test("SCH-34: Android says when the schedule has loaded too", async () => {
    const os = jest.replaceProperty(Platform, "OS", "android");
    await openApp();
    await load([rally]);
    os.restore();

    expect(announce.mock.calls).toEqual([["Schedule loaded"]]);
  });

  test("SCH-34: web says when the schedule has loaded too", async () => {
    const os = jest.replaceProperty(Platform, "OS", "web");
    await openApp();
    await load([rally]);

    expect(within(screen.getAllByTestId("announced")[0]).getByText("Schedule loaded")).toBeTruthy();
    os.restore();
  });

  test("SCH-36: on web, the keyboard can reach the list to scroll it", async () => {
    const os = jest.replaceProperty(Platform, "OS", "web");
    await openApp([rally]);

    expect(screen.getByTestId("agenda")).toHaveProp("tabIndex", 0);
    expect(screen.getByTestId("agenda")).toHaveProp("aria-label", "Schedule");
    os.restore();
  });

  test("SCH-34: Android keeps the views that announce changes", async () => {
    await openApp([rally]);

    // Without this, Android drops a plain view, and what it announces goes with it.
    for (const region of screen.getAllByTestId("announced")) {
      expect(region).toHaveProp("aria-live", "polite");
      expect(region).toHaveProp("collapsable", false);
    }
  });

  test("SCH-35: messages stay clear of the notch when the phone is on its side", async () => {
    jest.mocked(useSafeAreaInsets).mockReturnValue({ top: 0, bottom: 20, left: 59, right: 59 });
    const sides = () => StyleSheet.flatten(screen.getByTestId("message").props.style);
    await openApp();
    expect(sides()).toMatchObject({ paddingLeft: 83, paddingRight: 83 });

    await load([rally], { fromCache: true });
    await wait(3);
    expect(StyleSheet.flatten(screen.getByText(/You're offline/).props.style)).toMatchObject({
      paddingLeft: 75,
      paddingRight: 75,
    });
  });
});
