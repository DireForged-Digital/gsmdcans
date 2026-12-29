import { useLayoutEffect, useRef, useState } from "react";
import {
  Animated,
  type HostInstance,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  type ScrollViewInstance,
} from "react-native";

import { useLayout } from "../theme/layout";
import { type AgendaDay, findOpeningPlace } from "./agenda";
import type { ScheduleEvent } from "./event";

/** Where the agenda opens, the day that stays at the top, and holding the reader's place. */
export function useAgendaScroll(days: AgendaDay[], now: string) {
  const { height, isWide } = useLayout();
  const list = useRef<ScrollViewInstance>(null);
  const scrolledTo = useRef(0);
  /** Every day header and card on screen, by dayKey or cardKey. */
  const rows = useRef(new Map<string, HostInstance>());
  const keepRow = (key: string) => (row: HostInstance | null) => {
    if (row) rows.current.set(key, row);
    else rows.current.delete(key);
  };
  const topOf = (key: string) => rows.current.get(key)?.offsetTop ?? 0;
  const heightOf = (key: string) => rows.current.get(key)?.offsetHeight ?? 0;
  // In large text, a day's name could cover most of a small screen, so it only stays at the top if it's
  // short. On wide screens it's beside the events, so it covers nothing.
  const canPin = (date: string) => isWide || heightOf(dayKey(date)) <= height / 5;

  // Only when the schedule first shows, or shows again after a message. Doing it on every change would
  // pull people away from what they're reading.
  const hasOpened = useRef(false);
  function openAtTheRightPlace() {
    const wasOpen = hasOpened.current;
    hasOpened.current = days.length > 0;
    if (wasOpen || days.length === 0) return;
    const opening = findOpeningCard(days, now);
    if (!opening) return;
    const headerHeight = isWide || !canPin(opening.date) ? 0 : heightOf(dayKey(opening.date));
    jumpTo(topOf(cardKey(opening.event)) - headerHeight);
  }
  // Android ignores a jump until it has drawn the rows, so this repeats until the list moves.
  function jumpTo(y: number, triesLeft = 20) {
    list.current?.scrollTo({ y, animated: false });
    requestAnimationFrame(() => {
      if (scrolledTo.current === 0 && triesLeft > 0) jumpTo(y, triesLeft - 1);
    });
  }

  // We keep the day at the top ourselves. React Native's stickyHeaderIndices loses it on iOS when the
  // list moves without being touched.
  const [pinned, setPinned] = useState<{ date: string; hasLine: boolean }>();
  const [pushedUp] = useState(() => new Animated.Value(0));
  function updatePinned() {
    const y = scrolledTo.current;
    const index = days.findLastIndex(({ date }) => topOf(dayKey(date)) <= y);
    const day = days[index];
    if (!day || y <= 0 || !canPin(day.date)) {
      setPinned(undefined);
      return;
    }

    const headerHeight = heightOf(dayKey(day.date));
    const next = days.at(index + 1);
    pushedUp.setValue(next ? Math.min(0, topOf(dayKey(next.date)) - y - headerHeight) : 0);
    const hasLine = !isWide && topOf(cardKey(day.events[0])) < y + headerHeight;
    setPinned((before) =>
      before?.date === day.date && before.hasLine === hasLine
        ? before
        : { date: day.date, hasLine },
    );
  }

  // On web, we hold what's being read in place, because Safari before version 27 doesn't.
  const cardsBefore = useRef<{ key: string; top: number; bottom: number }[]>([]);
  function holdPlace() {
    const y = scrolledTo.current;
    const coveredByDay = pinned && !isWide ? heightOf(dayKey(pinned.date)) : 0;
    // An event that moved has a new key, so this finds the first card in view that didn't.
    const held = cardsBefore.current.find(
      ({ key, bottom }) => bottom > y + coveredByDay && rows.current.has(key),
    );
    const moved = held ? topOf(held.key) - held.top : 0;
    if (y > 0 && moved !== 0) {
      scrolledTo.current = Math.max(0, y + moved);
      list.current?.scrollTo({ y: scrolledTo.current, animated: false });
    }
    cardsBefore.current = days.flatMap(({ events }) =>
      events.map((event) => {
        const key = cardKey(event);
        return { key, top: topOf(key), bottom: topOf(key) + heightOf(key) };
      }),
    );
  }

  // The schedule or the screen's size may have changed, which moves rows without scrolling.
  useLayoutEffect(() => {
    if (Platform.OS === "web") holdPlace();
    updatePinned();
  });

  return {
    keepRow,
    pinned: pinned && { ...pinned, pushedUp },
    scrollProps: {
      ref: list,
      ...(Platform.OS === "web" && keyboardCanScroll),
      // Holds what's being read in place on iOS and Android. holdPlace does it on web.
      maintainVisibleContentPosition: { minIndexForVisible: 0 },
      style: Platform.OS === "web" && webStyle,
      onContentSizeChange: openAtTheRightPlace,
      onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrolledTo.current = nativeEvent.contentOffset.y;
        updatePinned();
      },
      scrollEventThrottle: 16,
    },
  };
}

export const dayKey = (date: string) => `day ${date}`;
/** Includes the time, so an event that moves gets a new card. With the same key, the list would scroll to follow it. */
export const cardKey = (event: ScheduleEvent) => `event ${event.id} ${event.startsAt}`;

// Safari's keyboard can't reach a list with nothing to tap in it. Remove this once cards are links.
const keyboardCanScroll = { tabIndex: 0, role: "region", "aria-label": "Schedule" } as const;

// React Native's types don't have these web styles.
const webStyle = {
  flexGrow: 1,
  // Without this, the browser and holdPlace both scroll.
  overflowAnchor: "none",
  // Draws the keyboard focus outline inside the list, where it isn't cut off.
  outlineOffset: -3,
};

/** Undefined means the top of the list. */
function findOpeningCard(
  days: AgendaDay[],
  now: string,
): { date: string; event: ScheduleEvent } | undefined {
  const place = findOpeningPlace(days, now);
  const day = days.find(({ date }) => date === place?.date);
  const event = day?.events.find(({ id }) => id === place?.eventId) ?? day?.events[0];
  if (!day || !event || event === days[0].events[0]) return undefined;
  return { date: day.date, event };
}
