// Publishes a schedule file to the Firestore emulator. Start it first with `pnpm emulator`.
//
//   pnpm schedule:publish schedule.json --dry-run
import { readFileSync } from "node:fs";

import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

import { describePlan, planPublish, readOptions } from "./planPublish.ts";

// Set before connecting, so the script can't reach a live project.
const emulator = "127.0.0.1:8080";
process.env.FIRESTORE_EMULATOR_HOST = emulator;

async function publish() {
  const { path, dryRun } = readOptions(process.argv.slice(2));
  const file: unknown = JSON.parse(readFileSync(path, "utf8"));

  await fetch(`http://${emulator}`).catch(() => {
    throw new Error("The emulator isn't running. Start it with `pnpm emulator`");
  });
  // The emulator keeps each project's data apart, so this has to be the project the app uses.
  initializeApp({ projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? "demo-gsmdcans" });
  const db = getFirestore();
  // A missing detail is undefined here, and Firestore refuses that by default.
  db.settings({ ignoreUndefinedProperties: true });

  const collection = db.collection("events");
  const { docs } = await collection.get();
  const plan = planPublish(
    file,
    docs.map((doc) => ({ id: doc.id, data: doc.data() })),
  );
  if (plan.problems.length > 0) {
    throw new Error(["Nothing was published:", ...plan.problems].join("\n  "));
  }

  if (!dryRun) {
    // One batch, so either every event is stored or none are.
    const batch = db.batch();
    for (const { id, ...fields } of [...plan.added, ...plan.changed]) {
      batch.set(collection.doc(id), fields);
    }
    await batch.commit();
  }
  console.log(describePlan(plan, { dryRun }).join("\n"));
}

publish().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
