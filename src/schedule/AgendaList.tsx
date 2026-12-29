import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { EventsState } from "../firebase/useEvents";
import { useColors } from "../theme/colors";
import { useLayout } from "../theme/layout";
import { buildAgenda } from "./agenda";
import { AgendaHeader } from "./AgendaHeader";
import { AgendaMessage, OfflineNote } from "./AgendaMessage";
import { dayColumn, DayHeader, wideDayHeight } from "./DayHeader";
import { EventCard } from "./EventCard";
import { cardKey, dayKey, useAgendaScroll } from "./useAgendaScroll";

type Props = { state: EventsState; retry: () => void; now: string };

const margin = 16;
const cardGap = 4;
const dayGap = 16;
const maxWidth = 1000;

export function AgendaList({ state, retry, now }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width, fontScale, isWide } = useLayout();
  const days = state.status === "loaded" ? buildAgenda(state.events) : [];
  const { keepRow, pinned, scrollProps } = useAgendaScroll(days, now);

  const sideMargin = isWide
    ? Math.max(margin, (width - insets.left - insets.right - maxWidth) / 2)
    : margin;
  const left = insets.left + sideMargin;
  const right = insets.right + sideMargin;

  return (
    <View style={{ flex: 1, backgroundColor: colors.header, paddingTop: insets.top }}>
      <View style={{ flex: 1, overflow: "hidden", backgroundColor: colors.surface }}>
        <ScrollView
          testID="agenda"
          contentContainerStyle={{ paddingBottom: margin + insets.bottom }}
          {...scrollProps}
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
        {pinned && <DayHeader date={pinned.date} left={left} right={right} pinned={pinned} />}
      </View>
      <OfflineNote state={state} />
    </View>
  );
}
