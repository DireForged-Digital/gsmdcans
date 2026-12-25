import { useEffect, useState } from "react";

import type { ScheduleEvent } from "../schedule/event";
import { watchEvents } from "./events";
import { parseEvent } from "./parseEvent";
import type { Snapshot } from "./snapshot";

export type EventsState =
  | { status: "loading" }
  | { status: "loaded"; events: ScheduleEvent[]; isOffline: boolean }
  | { status: "needs connection" }
  | { status: "error" };

// Saved data arrives before the server answers, even when online. Waiting keeps offline messages from flashing.
const offlineDelay = 3000;

/** The published events, kept up to date while the screen is open. */
export function useEvents(): { state: EventsState; retry: () => void } {
  const [state, setState] = useState<EventsState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let offlineTimer: ReturnType<typeof setTimeout> | undefined;
    let serverAnswered = false;

    const stop = watchEvents(
      ({ docs, fromCache }) => {
        clearTimeout(offlineTimer);
        serverAnswered ||= !fromCache;
        // With nothing saved, we can't tell an empty schedule from one that never loaded.
        const neverLoaded = !serverAnswered && docs.length === 0;

        const events = readEvents(docs);
        if (!neverLoaded) setState({ status: "loaded", events, isOffline: false });
        if (fromCache) {
          offlineTimer = setTimeout(
            () =>
              setState(
                neverLoaded
                  ? { status: "needs connection" }
                  : { status: "loaded", events, isOffline: true },
              ),
            offlineDelay,
          );
        }
      },
      (error) => {
        clearTimeout(offlineTimer);
        console.warn(`Reading events failed: ${error.message}`);
        setState({ status: "error" });
      },
    );

    return () => {
      clearTimeout(offlineTimer);
      stop();
    };
  }, [attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt(attempt + 1);
  }

  return { state, retry };
}

function readEvents(docs: Snapshot["docs"]): ScheduleEvent[] {
  return docs.flatMap(({ id, data }) => {
    const parsed = parseEvent(id, data);
    if ("event" in parsed) return [parsed.event];

    console.warn(`Skipped event ${id}: ${parsed.problem}`);
    return [];
  });
}
