import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { toVenueTime } from "./venueTime";

const checkEvery = 10_000;

/** The time at the venue. Updates as each minute passes, and right away on return to the app. */
export function useVenueNow(): string {
  const [now, setNow] = useState(() => toVenueTime(new Date()));

  useEffect(() => {
    // Nothing redraws until the minute changes, because the text stays the same.
    const update = () => setNow(toVenueTime(new Date()));
    const timer = setInterval(update, checkEvery);
    const subscription = AppState.addEventListener("change", update);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return now;
}
