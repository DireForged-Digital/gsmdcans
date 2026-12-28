import { useLayoutEffect, useRef, useState } from "react";
import {
  Animated,
  type HostInstance,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { EventsState } from "../firebase/useEvents";
import { useColors } from "../theme/colors";
import { useLayout } from "../theme/layout";
import { type AgendaDay, buildAgenda, findOpeningPlace } from "./agenda";
import { AgendaHeader } from "./AgendaHeader";
import { AgendaMessage, OfflineNote } from "./AgendaMessage";
import { dayColumn, DayHeader, wideDayHeight } from "./DayHeader";
import type { ScheduleEvent } from "./event";
import { EventCard } from "./EventCard";

type Props = { state: EventsState; retry: () => void; now: string };

const margin = 16;
const cardGap = 4;
const dayGap = 16;
const maxWidth = 1000;

export function AgendaList({ state, retry, now }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale, isWide } = useLayout();
  const days = state.status === "loaded" ? buildAgenda(state.events) : [];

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
  /** A day at the top leaves room for events. On wide screens it's beside them, so it always fits. */
  const canPin = (date: string) => isWide || heightOf(dayKey(date)) <= height / 5;

  // Only when the schedule shows after a message. After that, the list never scrolls by itself.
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

  // We keep the day at the top ourselves. React Native's way loses it on iOS when the list moves by itself.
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

  const sideMargin = isWide
    ? Math.max(margin, (width - insets.left - insets.right - maxWidth) / 2)
    : margin;
  const left = insets.left + sideMargin;
  const right = insets.right + sideMargin;

  return (
    <View style={{ flex: 1, backgroundColor: colors.header, paddingTop: insets.top }}>
      <View style={{ flex: 1, overflow: "hidden", backgroundColor: colors.surface }}>
        <ScrollView
          ref={list}
          testID="agenda"
          contentContainerStyle={{ paddingBottom: margin + insets.bottom }}
          // Holds what's being read in place on iOS and Android. holdPlace does it on web.
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          style={Platform.OS === "web" && browserDoesNotHoldPlace}
          onContentSizeChange={openAtTheRightPlace}
          onScroll={({ nativeEvent }) => {
            scrolledTo.current = nativeEvent.contentOffset.y;
            updatePinned();
          }}
          scrollEventThrottle={16}
        >
          <AgendaHeader />
          <AgendaMessage state={state} retry={retry} />
          {/* Each row is the list's own child, not inside its day, so the list can hold it in place. */}
          {days.flatMap(({ date, events }) => [
            <DayHeader
              key={dayKey(date)}
              ref={keepRow(dayKey(date))}
              date={date}
              left={left}
              right={right}
            />,
            ...events.map((event) => (
              <EventCard
                key={cardKey(event)}
                ref={keepRow(cardKey(event))}
                event={event}
                now={now}
                style={{
                  marginTop: cardGap,
                  marginBottom: event === events.at(-1) ? dayGap : cardGap,
                  // One short event could be less tall than the day beside it.
                  ...(isWide &&
                    events.length === 1 && {
                      minHeight: Math.max(64, wideDayHeight(fontScale) - cardGap - dayGap),
                    }),
                  marginLeft: left + (isWide ? dayColumn * fontScale : 0),
                  marginRight: right,
                }}
              />
            )),
          ])}
        </ScrollView>
        {pinned && (
          <DayHeader
            date={pinned.date}
            left={left}
            right={right}
            pinned={{ hasLine: pinned.hasLine, pushedUp }}
          />
        )}
      </View>
      <OfflineNote state={state} />
    </View>
  );
}

const dayKey = (date: string) => `day ${date}`;
/** Changes with the time, so an event that moves gets a new card. The list would follow the old one. */
const cardKey = (event: ScheduleEvent) => `event ${event.id} ${event.startsAt}`;

// React Native's types don't have this web style. Without it, the browser and holdPlace both scroll.
const browserDoesNotHoldPlace = { flexGrow: 1, overflowAnchor: "none" };

/** The card to open at. None means the top of the list. */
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
