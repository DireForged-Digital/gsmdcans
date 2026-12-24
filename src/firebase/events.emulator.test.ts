import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteApp, getApp } from "firebase/app";
import { doc, setDoc } from "firebase/firestore";

import { watchEvents } from "./events.web";
import type { Snapshot } from "./snapshot";

const rally = {
  title: "Rally",
  kind: "working",
  startsAt: "2027-11-16T08:00",
  status: "scheduled",
};

let env: RulesTestEnvironment;

beforeAll(async () => {
  process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = "demo-gsmdcans";
  env = await initializeTestEnvironment({ projectId: "demo-gsmdcans" });
  await env.clearFirestore();
});

afterAll(async () => {
  await deleteApp(getApp());
  await env.cleanup();
});

async function store(id: string, data: object) {
  await env.withSecurityRulesDisabled(async (admin) => {
    await setDoc(doc(admin.firestore(), "events", id), data);
  });
}

test("web reads events live from the emulator", async () => {
  await store("2027-rally", rally);
  const snapshots: Snapshot[] = [];
  const stop = watchEvents(
    (snapshot) => snapshots.push(snapshot),
    (error) => {
      throw error;
    },
  );

  await until(() => snapshots.at(-1)?.fromCache === false);
  expect(snapshots.at(-1)?.docs).toEqual([{ id: "2027-rally", data: rally }]);

  const later = { ...rally, startsAt: "2027-11-16T14:00" };
  await store("2027-rally", later);
  await until(() => JSON.stringify(snapshots.at(-1)?.docs).includes("14:00"));
  expect(snapshots.at(-1)?.docs).toEqual([{ id: "2027-rally", data: later }]);

  stop();
});

async function until(isDone: () => boolean) {
  const deadline = Date.now() + 4000;
  while (!isDone() && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}
