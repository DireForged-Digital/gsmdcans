import { type ReactNode, useEffect } from "react";
import {
  AccessibilityInfo,
  Image,
  type ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import calendarIcon from "../../assets/images/calendar.png";
import errorIcon from "../../assets/images/error.png";
import infoIcon from "../../assets/images/info.png";
import waitIcon from "../../assets/images/wait.png";
import type { EventsState } from "../firebase/useEvents";
import { useColors } from "../theme/colors";
import { text } from "../theme/text";

type Message = { icon: ImageSourcePropType; title: string; body: string };

function messageFor(state: EventsState): Message | undefined {
  switch (state.status) {
    case "loading":
      return {
        icon: waitIcon,
        title: "Loading the schedule…",
        body: "This usually takes a few seconds.",
      };
    case "needs connection":
      return {
        icon: infoIcon,
        title: "Connect to the internet to see the schedule",
        body: "It will load by itself once you're connected.",
      };
    case "error":
      return {
        icon: errorIcon,
        title: "We couldn't load the schedule",
        body: "Check your connection, then try again.",
      };
    case "loaded":
      if (state.events.length > 0) return undefined;
      return {
        icon: calendarIcon,
        title: "The schedule isn't posted yet",
        body: "It will show up here as soon as it's ready.",
      };
  }
}

/** What to show in place of the schedule, if anything. */
export function AgendaMessage({ state, retry }: { state: EventsState; retry: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const message = messageFor(state);

  return (
    <View>
      <Announced words={message ? `${message.title}. ${message.body}` : "Schedule loaded"}>
        {message && (
          <View
            testID="message"
            style={[
              styles.message,
              { paddingLeft: 24 + insets.left, paddingRight: 24 + insets.right },
            ]}
          >
            <Image
              source={message.icon}
              alt=""
              aria-hidden
              tintColor={colors.primary}
              style={styles.icon}
            />
            <Text
              role="heading"
              {...{ "aria-level": 2 }}
              style={[text.sectionTitle, styles.centered, { color: colors.ink }]}
            >
              {message.title}
            </Text>
            <Text style={[text.body, styles.centered, { color: colors.muted }]}>
              {message.body}
            </Text>
          </View>
        )}
      </Announced>
      {state.status === "error" && (
        <Pressable
          role="button"
          onPress={retry}
          style={[styles.button, { backgroundColor: colors.primary }]}
        >
          <Text style={[text.bodyBold, { color: colors.onPrimary }]}>Try Again</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Sits outside the list, because the list often opens partway down. */
export function OfflineNote({ state }: { state: EventsState }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isOffline = state.status === "loaded" && state.isOffline;
  const words = "You're offline. This schedule may be out of date.";

  return (
    <Announced words={isOffline ? words : undefined}>
      {isOffline && (
        <Text
          style={[
            text.detailBold,
            styles.note,
            {
              color: colors.info,
              backgroundColor: colors.infoBackground,
              borderColor: colors.info,
              paddingBottom: 8 + insets.bottom,
              paddingLeft: 16 + insets.left,
              paddingRight: 16 + insets.right,
            },
          ]}
        >
          {words}
        </Text>
      )}
    </Announced>
  );
}

/**
 * Screen readers say the words when they change. Always on screen, so they notice the change.
 * With no children, the words are only heard.
 */
function Announced({ words, children }: { words: string | undefined; children: ReactNode }) {
  const isOnlyHeard = !children;
  useEffect(() => {
    // Android and web use aria-live, which iOS doesn't have. Android can't use it for words that don't show.
    if (words && (Platform.OS === "ios" || (Platform.OS === "android" && isOnlyHeard))) {
      AccessibilityInfo.announceForAccessibility(words);
    }
  }, [words, isOnlyHeard]);

  // Android drops plain views, and what they announce, unless collapsable is false.
  return (
    <View testID="announced" aria-live="polite" collapsable={false}>
      {children}
      {/* Browsers only say what's on the page, so this is there but can't be seen. */}
      {isOnlyHeard && words && Platform.OS === "web" && <Text style={styles.unseen}>{words}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  message: { paddingTop: 40, alignItems: "center", gap: 12 },
  icon: { width: 40, height: 40 },
  centered: { textAlign: "center" },
  button: {
    marginTop: 24,
    alignSelf: "center",
    minHeight: 56,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: "center",
  },
  unseen: { position: "absolute", width: 1, height: 1, overflow: "hidden" },
  note: { paddingTop: 8, borderTopWidth: 2, textAlign: "center" },
});
