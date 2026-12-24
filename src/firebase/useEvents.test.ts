import { act, renderHook } from "@testing-library/react-native";

import { watchEvents } from "./events";
import type { Snapshot } from "./snapshot";
import { useEvents } from "./useEvents";

jest.mock("./events", () => ({ watchEvents: jest.fn() }));

const rally = {
  title: "Rally",
  kind: "working",
  startsAt: "2027-11-16T08:00",
  status: "scheduled",
};
const docs = [{ id: "2027-rally", data: rally }];
const events = [{ id: "2027-rally", ...rally }];

/** Stands in for Firestore: sends what the test tells it to, to whoever is watching. */
const watchers = new Set<Parameters<typeof watchEvents>>();
async function send(snapshot: Snapshot) {
  await act(async () => watchers.forEach(([onChange]) => onChange(snapshot)));
}
async function fail() {
  await act(async () => watchers.forEach(([, onError]) => onError(new Error("denied"))));
}
async function wait(seconds: number) {
  await act(async () => jest.advanceTimersByTime(seconds * 1000));
}

let logged: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  logged = jest.spyOn(console, "warn").mockImplementation(() => {});
  watchers.clear();
  jest.mocked(watchEvents).mockImplementation((...watcher) => {
    watchers.add(watcher);
    return () => watchers.delete(watcher);
  });
});

afterEach(() => {
  logged.mockRestore();
  jest.useRealTimers();
});

test("is loading until the first answer", async () => {
  const { result } = await renderHook(() => useEvents());

  expect(result.current.state).toEqual({ status: "loading" });
});

test("gives the events, and updates when one changes", async () => {
  const { result } = await renderHook(() => useEvents());

  await send({ docs, fromCache: false });
  expect(result.current.state).toEqual({ status: "loaded", events, isOffline: false });

  await send({
    docs: [{ id: "2027-rally", data: { ...rally, status: "cancelled" } }],
    fromCache: false,
  });
  expect(result.current.state).toEqual({
    status: "loaded",
    events: [{ ...events[0], status: "cancelled" }],
    isOffline: false,
  });
});

test("gives an empty list when nothing is published", async () => {
  const { result } = await renderHook(() => useEvents());

  await send({ docs: [], fromCache: false });

  expect(result.current.state).toEqual({ status: "loaded", events: [], isOffline: false });
});

describe("offline", () => {
  test("shows saved events right away, then says it's offline", async () => {
    const { result } = await renderHook(() => useEvents());

    await send({ docs, fromCache: true });
    expect(result.current.state).toEqual({ status: "loaded", events, isOffline: false });

    await wait(3);
    expect(result.current.state).toEqual({ status: "loaded", events, isOffline: true });
  });

  test("never says it's offline when the server answers soon after the saved events", async () => {
    const { result } = await renderHook(() => useEvents());

    await send({ docs, fromCache: true });
    await wait(1);
    await send({ docs, fromCache: false });
    await wait(60);

    expect(result.current.state).toEqual({ status: "loaded", events, isOffline: false });
  });

  test("clears once it's back online", async () => {
    const { result } = await renderHook(() => useEvents());
    await send({ docs, fromCache: true });
    await wait(3);

    await send({ docs, fromCache: false });

    expect(result.current.state).toEqual({ status: "loaded", events, isOffline: false });
  });

  test("needs a connection if nothing was ever loaded, then loads by itself", async () => {
    const { result } = await renderHook(() => useEvents());

    await send({ docs: [], fromCache: true });
    await wait(3);
    expect(result.current.state).toEqual({ status: "needs connection" });

    await send({ docs, fromCache: false });
    expect(result.current.state).toEqual({ status: "loaded", events, isOffline: false });
  });
});

describe("before anything is published", () => {
  const nothing = { status: "loaded", events: [], isOffline: false };

  test("reopening online keeps loading until the server answers", async () => {
    const { result } = await renderHook(() => useEvents());

    await send({ docs: [], fromCache: true });
    await wait(1);
    expect(result.current.state).toEqual({ status: "loading" });

    await send({ docs: [], fromCache: false });
    await wait(60);
    expect(result.current.state).toEqual(nothing);
  });

  test("losing the connection keeps the empty schedule, then says it's offline", async () => {
    const { result } = await renderHook(() => useEvents());
    await send({ docs: [], fromCache: false });

    await send({ docs: [], fromCache: true });
    expect(result.current.state).toEqual(nothing);

    await wait(3);
    expect(result.current.state).toEqual({ ...nothing, isOffline: true });
  });
});

test("skips and logs an event stored wrong, and keeps the rest", async () => {
  const { result } = await renderHook(() => useEvents());

  await send({
    docs: [...docs, { id: "2027-broken", data: { ...rally, title: 5 } }],
    fromCache: false,
  });

  expect(result.current.state).toEqual({ status: "loaded", events, isOffline: false });
  expect(logged).toHaveBeenCalledWith(expect.stringMatching(/2027-broken.*title/));
});

test("says when reading fails, and loads after a retry", async () => {
  const { result } = await renderHook(() => useEvents());
  await fail();
  expect(result.current.state).toEqual({ status: "error" });

  await act(async () => result.current.retry());
  expect(result.current.state).toEqual({ status: "loading" });
  expect(watchers.size).toBe(1);

  await send({ docs, fromCache: false });
  expect(result.current.state).toEqual({ status: "loaded", events, isOffline: false });
});

test("stops watching when the screen closes", async () => {
  const { unmount } = await renderHook(() => useEvents());
  expect(watchers.size).toBe(1);

  await unmount();

  expect(watchers.size).toBe(0);
});
