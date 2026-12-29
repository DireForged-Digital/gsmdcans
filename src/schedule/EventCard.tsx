import type { Ref } from "react";
import { type HostInstance, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { type Colors, useColors } from "../theme/colors";
import { useLayout } from "../theme/layout";
import { text } from "../theme/text";
import { type Progress, progressOf } from "./agenda";
import type { ScheduleEvent } from "./event";
import { formatTime, useUses24HourClock } from "./formatTime";

type Look = { label?: string; labelColor?: string; background: string; isQuiet?: boolean };

function lookOf(progress: Progress, colors: Colors): Look {
  switch (progress) {
    case "upcoming":
    case "started":
      return { background: colors.card };
    case "in progress":
      return {
        label: "In progress",
        labelColor: colors.inProgress,
        background: colors.inProgressCard,
      };
    case "ended":
      return {
        label: "Ended",
        labelColor: colors.muted,
        background: colors.endedCard,
        isQuiet: true,
      };
    case "cancelled":
      return {
        label: "Cancelled",
        labelColor: colors.cancelled,
        background: colors.cancelledCard,
        isQuiet: true,
      };
  }
}

type Props = { event: ScheduleEvent; now: string; style: ViewStyle; ref: Ref<HostInstance> };

export function EventCard({ event, now, style, ref }: Props) {
  const colors = useColors();
  const { fontScale, isNarrow } = useLayout();
  const time = formatTime(event.startsAt, useUses24HourClock());
  const { label, labelColor, background, isQuiet } = lookOf(progressOf(event, now), colors);
  const color = isQuiet ? colors.muted : colors.ink;

  return (
    <View
      ref={ref}
      accessible
      role="group"
      accessibilityLabel={[time, event.title, label, event.location].filter(Boolean).join(", ")}
      style={[
        styles.card,
        !isNarrow && styles.sideBySide,
        !isQuiet && styles.raised,
        { backgroundColor: background },
        style,
      ]}
    >
      <Text
        style={[
          isQuiet ? text.body : text.bodyBold,
          { color },
          !isNarrow && { width: 84 * fontScale },
        ]}
      >
        {time}
      </Text>
      <View style={!isNarrow && styles.details}>
        <Text style={[isQuiet ? text.itemTitleQuiet : text.itemTitle, { color }]}>
          {event.title}
        </Text>
        {label && <Text style={[text.detailBold, { color: labelColor }]}>{label}</Text>}
        {event.location && (
          <Text style={[text.detail, { color: colors.muted }]}>{event.location}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 64, padding: 12, borderRadius: 8, justifyContent: "center" },
  sideBySide: { flexDirection: "row", justifyContent: "flex-start", gap: 12 },
  raised: { boxShadow: "0 1px 3px rgba(22, 21, 28, 0.25)" },
  details: { flex: 1 },
});
