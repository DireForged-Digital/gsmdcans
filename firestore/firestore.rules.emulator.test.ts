import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  setLogLevel,
  updateDoc,
} from "firebase/firestore";

let env: RulesTestEnvironment;

// Refused writes are expected here, and each one logs a warning.
setLogLevel("error");

beforeAll(async () => {
  // The emulator loads firestore.rules itself, from firebase.json.
  env = await initializeTestEnvironment({ projectId: "demo-gsmdcans" });
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (admin) => {
    await setDoc(doc(admin.firestore(), "events/2027-rally"), { title: "Rally" });
    await setDoc(doc(admin.firestore(), "registrations/example"), { dog: "Example" });
  });
});

afterAll(async () => {
  await env.cleanup();
});

const people = {
  "without an account": () => env.unauthenticatedContext().firestore(),
  "with an account": () => env.authenticatedContext("someone").firestore(),
};

describe.each(Object.entries(people))("%s", (_, connect) => {
  test("SCH-45: anyone can read the schedule", async () => {
    const db = connect();

    await assertSucceeds(getDocs(collection(db, "events")));
    await assertSucceeds(getDoc(doc(db, "events/2027-rally")));
  });

  test("SCH-46: nobody can add, change or delete an event", async () => {
    const db = connect();

    await assertFails(setDoc(doc(db, "events/2027-herding"), { title: "Herding" }));
    await assertFails(updateDoc(doc(db, "events/2027-rally"), { title: "Changed" }));
    await assertFails(deleteDoc(doc(db, "events/2027-rally")));
  });

  test("SCH-47: nobody can read or write anything else", async () => {
    const db = connect();

    await assertFails(getDocs(collection(db, "registrations")));
    await assertFails(getDoc(doc(db, "registrations/example")));
    await assertFails(setDoc(doc(db, "registrations/new"), { dog: "New" }));
    await assertFails(getDoc(doc(db, "events/2027-rally/private/notes")));
    await assertFails(setDoc(doc(db, "events/2027-rally/private/notes"), { note: "New" }));
  });
});
