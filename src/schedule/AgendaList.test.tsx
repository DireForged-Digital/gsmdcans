import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AgendaList } from "./AgendaList";
import type { ScheduleEvent } from "./event";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: jest.fn(),
}));

function event(id: string, startsAt: string): ScheduleEvent {
  return { id, title: id, startsAt, status: "scheduled" };
}
const events = [
  event("rally", "2027-11-16T08:00"),
  event("match", "2027-11-16T13:00"),
  event("seminar", "2027-11-17T13:00"),
];
// Jest has no layout, so each row gets a made-up place.
const tops: Record<string, number> = {
  "Tuesday, November 16": 120,
  rally: 160,
  match: 260,
  "Wednesday, November 17": 380,
  seminar: 420,
};

let headerHeight = 40;

beforeAll(() => {
  Object.defineProperties(View.prototype, {
    offsetTop: {
      get() {
        const { testID, accessibilityLabel } = this.props;
        return tops[testID ?? accessibilityLabel.split(", ")[1]];
      },
    },
    offsetHeight: { get: () => headerHeight },
  });
});

const noInsets = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const phone = { width: 390, height: 844, scale: 3, fontScale: 1 };

async function show(size = phone, now = "2027-10-01T09:00") {
  jest.mocked(useWindowDimensions).mockReturnValue(size);
  await render(
    <SafeAreaProvider initialMetrics={noInsets}>
      <AgendaList
        state={{ status: "loaded", events, isOffline: false }}
        retry={() => {}}
        now={now}
      />
    </SafeAreaProvider>,
  );
}
async function scroll(y: number) {
  await fireEvent.scroll(screen.getByTestId("agenda"), {
    nativeEvent: { contentOffset: { y } },
  });
}
const pinned = () => screen.queryByTestId("pinned day", { includeHiddenElements: true });
const hasLine = () => StyleSheet.flatten(pinned()?.props.style).boxShadow !== undefined;
const shift = () => StyleSheet.flatten(pinned()?.props.style).transform;

describe("the day at the top", () => {
  test("is the day being read, and the next day pushes it away", async () => {
    await show();
    expect(pinned()).toBeNull();

    await scroll(130);
    expect(pinned()).toHaveTextContent("Tuesday, November 16");
    expect(shift()).toEqual([{ translateY: 0 }]);

    await scroll(365);
    expect(pinned()).toHaveTextContent("Tuesday, November 16");
    expect(shift()).toEqual([{ translateY: -25 }]);

    await scroll(380);
    expect(pinned()).toHaveTextContent("Wednesday, November 17");
    expect(shift()).toEqual([{ translateY: 0 }]);

    await scroll(0);
    expect(pinned()).toBeNull();
  });

  test("has a line under it only while its events slide under it", async () => {
    await show();

    await scroll(120);
    expect(hasLine()).toBe(false);

    await scroll(121);
    expect(hasLine()).toBe(true);
  });

  test("has no line on wide screens, where nothing slides under it", async () => {
    await show({ ...phone, width: 1100 });

    await scroll(200);

    expect(pinned()).toBeOnTheScreen();
    expect(hasLine()).toBe(false);
  });

  test("is hidden from screen readers, which already read it in the list", async () => {
    await show();
    await scroll(130);

    expect(screen.queryByTestId("pinned day")).toBeNull();
  });

  describe("leaves room for events", () => {
    afterEach(() => {
      headerHeight = 40;
    });

    test.each([
      ["shows at a fifth of the screen's height", phone, 168, true],
      ["goes when it needs more", phone, 170, false],
      ["shows at any height on wide screens", { ...phone, width: 844, height: 390 }, 80, true],
    ])("%s", async (_, size, height, shows) => {
      headerHeight = height;
      await show(size);
      await scroll(130);

      expect(pinned() !== null).toBe(shows);
    });
  });
});

describe("opening partway down", () => {
  const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");
  const nextFrame = () => act(async () => jest.advanceTimersToNextFrame());

  beforeEach(async () => {
    jest.useFakeTimers();
    scrollTo.mockClear();
    await show(phone, "2027-11-16T12:00");
    await fireEvent(screen.getByTestId("agenda"), "contentSizeChange", 390, 2000);
  });
  afterEach(() => jest.useRealTimers());

  test("tries again until the list moves, because Android isn't always ready", async () => {
    await nextFrame();
    expect(scrollTo.mock.calls.length).toBeGreaterThan(1);
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 220, animated: false });

    await scroll(220);
    scrollTo.mockClear();
    await nextFrame();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test("gives up when everything already fits on screen", async () => {
    await act(async () => jest.advanceTimersByTime(5000));

    expect(scrollTo.mock.calls.length).toBeLessThanOrEqual(21);
  });
});
