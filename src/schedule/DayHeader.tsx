import type { Ref } from "react";
import { Animated, type HostInstance, StyleSheet, Text, View } from "react-native";

import { useColors } from "../theme/colors";
import { useLayout } from "../theme/layout";
import { text } from "../theme/text";
import { formatDay } from "./formatTime";

const padding = 8;

/** Room for the day beside its events on wide screens. Grows with the text. */
export const dayColumn = 244;

/** A day's name takes two lines on wide screens. */
export const wideDayHeight = (fontScale: number) =>
  2 * text.sectionTitle.lineHeight * fontScale + 2 * padding;

type Props = {
  date: string;
  left: number;
  right: number;
  ref?: Ref<HostInstance>;
  /** For the copy that stays at the top while its events scroll. */
  pinned?: { hasLine: boolean; pushedUp: Animated.Value };
};

export function DayHeader({ date, left, right, ref, pinned }: Props) {
  const colors = useColors();
  const { fontScale, isWide } = useLayout();
  const day = formatDay(date);

  // On wide screens it takes no room of its own, so the day's events start beside it.
  const height = wideDayHeight(fontScale);
  const place = isWide
    ? { marginLeft: left, width: dayColumn * fontScale, height, marginBottom: -height }
    : { paddingLeft: left, paddingRight: right };
  const style = [styles.day, place];
  const words = isWide ? day.replace(", ", ",\n") : day.replace(/ (\d+)$/, "\u00a0$1");
  const wordStyle = [text.sectionTitle, { color: colors.ink }];

  if (pinned) {
    return (
      <Animated.View
        testID="pinned day"
        // The list already has this day, so screen readers skip the copy.
        aria-hidden
        style={[
          style,
          styles.pinned,
          { backgroundColor: colors.surface },
          !isWide && styles.fullWidth,
          pinned.hasLine && { boxShadow: `0 1px 0 ${colors.line}` },
          { transform: [{ translateY: pinned.pushedUp }] },
        ]}
      >
        <Text style={wordStyle}>{words}</Text>
      </Animated.View>
    );
  }
  return (
    <View ref={ref} testID={day} style={style}>
      <Text role="heading" {...{ "aria-level": 2 }} style={wordStyle}>
        {words}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  day: { paddingVertical: padding },
  pinned: { position: "absolute", top: 0, pointerEvents: "none" },
  fullWidth: { left: 0, right: 0 },
});
