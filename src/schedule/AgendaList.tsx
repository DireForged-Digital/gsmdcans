import { useLayoutEffect, useRef, useState } from "react";
import {
  Animated,
  type HostInstance,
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
import { dayColumn, DayHeader } from "./DayHeader";
import { EventCard } from "./EventCard";

type Props = { state: EventsState; retry: () => void; now: string };

const margin = 16;
const maxWidth = 1000;

export function AgendaList({ state, retry, now }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale, isWide } = useLayout();
  const days = state.status === "loaded" ? buildAgenda(state.events) : [];

  const list = useRef<ScrollViewInstance>(null);
  const scrolledTo = useRef(0);
  /** Every day header and card on screen, by date or event ID. */
  const rows = useRef(new Map<string, HostInstance>());
  const keepRow = (key: string) => (row: HostInstance | null) => {
    if (row) rows.current.set(key, row);
    else rows.current.delete(key);
  };
  const topOf = (key: string) => rows.current.get(key)?.offsetTop ?? 0;
  const heightOf = (key: string) => rows.current.get(key)?.offsetHeight ?? 0;
  /** A day at the top leaves room for events. On wide screens it's beside them, so it always fits. */
  const canPin = (date: string) => isWide || heightOf(date) <= height / 5;

  // Only when the schedule first shows. After that, the list never scrolls by itself.
  const hasOpened = useRef(false);
  function openAtTheRightPlace() {
    if (hasOpened.current || days.length === 0) return;
    hasOpened.current = true;
    const opening = findOpeningCard(days, now);
    if (!opening) return;
    const headerHeight = isWide || !canPin(opening.date) ? 0 : heightOf(opening.date);
    jumpTo(topOf(opening.id) - headerHeight);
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
    const index = days.findLastIndex(({ date }) => topOf(date) <= y);
    const day = days[index];
    if (!day || y <= 0 || !canPin(day.date)) {
      setPinned(undefined);
      return;
    }

    const headerHeight = heightOf(day.date);
    const next = days.at(index + 1);
    pushedUp.setValue(next ? Math.min(0, topOf(next.date) - y - headerHeight) : 0);
    const hasLine = !isWide && topOf(day.events[0].id) < y + headerHeight;
    setPinned((before) =>
      before?.date === day.date && before.hasLine === hasLine
        ? before
        : { date: day.date, hasLine },
    );
  }
  // The schedule or the screen's size may have changed, which moves rows without scrolling.
  useLayoutEffect(updatePinned);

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
          // Holds what's being read in place when something above it changes. Browsers do this themselves.
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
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
            <DayHeader key={date} ref={keepRow(date)} date={date} left={left} right={right} />,
            ...events.map((event) => (
              <EventCard
                key={event.id}
                ref={keepRow(event.id)}
                event={event}
                now={now}
                style={{
                  marginTop: 4,
                  marginBottom: event === events.at(-1) ? 16 : 4,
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

/** The card to open at. None means the top of the list. */
function findOpeningCard(days: AgendaDay[], now: string): { date: string; id: string } | undefined {
  const place = findOpeningPlace(days, now);
  const day = days.find(({ date }) => date === place?.date);
  const id = place?.eventId ?? day?.events[0].id;
  if (!day || !id || id === days[0].events[0].id) return undefined;
  return { date: day.date, id };
}
