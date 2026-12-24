/** What Firestore gives us, in one form for mobile and web. */
export type Snapshot = {
  docs: { id: string; data: unknown }[];
  /** True until the server confirms it, so also whenever we're offline. */
  fromCache: boolean;
};

/** Calls `onChange` now and after every change. Returns a function that stops it. */
export type Watch = (
  onChange: (snapshot: Snapshot) => void,
  onError: (error: Error) => void,
) => () => void;
