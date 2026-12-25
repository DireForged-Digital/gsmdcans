import { connectFirestoreEmulator, onSnapshot } from "@react-native-firebase/firestore";
import { Platform } from "react-native";

import { watchEvents } from "./events";

// React Native Firebase only runs on a device, so this checks what we ask it to do.
jest.mock("@react-native-firebase/firestore", () => ({
  collection: jest.fn(),
  connectFirestoreEmulator: jest.fn(),
  getFirestore: jest.fn(() => "db"),
  onSnapshot: jest.fn(),
}));

const developing = __DEV__;
afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  Object.assign(globalThis, { __DEV__: developing });
});

test.each([
  ["ios", "127.0.0.1"],
  ["android", "10.0.2.2"],
] as const)("while developing on %s, uses the emulator before reading", (os, host) => {
  jest.replaceProperty(Platform, "OS", os);
  jest.mocked(onSnapshot).mockImplementationOnce(() => {
    expect(connectFirestoreEmulator).toHaveBeenCalledWith("db", host, 8080);
    return () => {};
  });

  watchEvents(jest.fn(), jest.fn());

  expect(onSnapshot).toHaveBeenCalledTimes(1);
});

test("a released app doesn't use the emulator", () => {
  Object.assign(globalThis, { __DEV__: false });

  watchEvents(jest.fn(), jest.fn());

  expect(connectFirestoreEmulator).not.toHaveBeenCalled();
});

test("passes on each event, and whether it came from the saved copy", () => {
  const onChange = jest.fn();
  watchEvents(onChange, jest.fn());
  const listener: unknown = jest.mocked(onSnapshot).mock.calls[0]?.[2];
  if (typeof listener !== "function") throw new Error("not listening");

  listener({
    docs: [{ id: "2027-rally", data: () => ({ title: "Rally" }) }],
    metadata: { fromCache: true },
  });

  expect(onChange).toHaveBeenCalledWith({
    docs: [{ id: "2027-rally", data: { title: "Rally" } }],
    fromCache: true,
  });
});
