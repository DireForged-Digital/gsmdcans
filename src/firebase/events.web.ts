import { initializeApp } from "firebase/app";
import {
  collection,
  connectFirestoreEmulator,
  type Firestore,
  getFirestore,
  onSnapshot,
} from "firebase/firestore";

import type { Watch } from "./snapshot";

let db: Firestore | undefined;

// Web. Nothing is saved, so reopening the page needs a connection. Mobile is in events.ts.
export const watchEvents: Watch = (onChange, onError) => {
  db ??= connect();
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

function connect(): Firestore {
  // Public values from .env.local. Expo needs each one written out in full.
  const firestore = getFirestore(
    initializeApp({
      apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    }),
  );
  // While developing, always the emulator.
  if (__DEV__) connectFirestoreEmulator(firestore, "127.0.0.1", 8080);
  return firestore;
}
