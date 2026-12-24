import {
  collection,
  connectFirestoreEmulator,
  getFirestore,
  onSnapshot,
} from "@react-native-firebase/firestore";
import { Platform } from "react-native";

import type { Watch } from "./snapshot";

// Mobile. Saves what it loads, so the schedule opens offline. Web is in events.web.ts.
export const watchEvents: Watch = (onChange, onError) => {
  const db = getFirestore();
  // While developing, always the emulator. Android's emulator reaches the laptop at 10.0.2.2.
  if (__DEV__) {
    connectFirestoreEmulator(db, Platform.OS === "android" ? "10.0.2.2" : "127.0.0.1", 8080);
  }

  return onSnapshot(
    collection(db, "events"),
    { includeMetadataChanges: true },
    ({ docs, metadata }) =>
      onChange({
        docs: docs.map((doc) => ({ id: doc.id, data: doc.data() })),
        fromCache: metadata.fromCache,
      }),
    onError,
  );
};
