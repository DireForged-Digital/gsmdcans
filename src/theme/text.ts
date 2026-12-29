import { AtkinsonHyperlegible_400Regular } from "@expo-google-fonts/atkinson-hyperlegible/400Regular";
import { AtkinsonHyperlegible_700Bold } from "@expo-google-fonts/atkinson-hyperlegible/700Bold";
import { SourceSerif4_600SemiBold } from "@expo-google-fonts/source-serif-4/600SemiBold";
import { SourceSerif4_700Bold } from "@expo-google-fonts/source-serif-4/700Bold";
import { StyleSheet } from "react-native";

export const fonts = {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
  SourceSerif4_600SemiBold,
  SourceSerif4_700Bold,
};

// Each weight is its own font, so these never set fontWeight.
const regular = { fontFamily: "AtkinsonHyperlegible_400Regular" };
const bold = { fontFamily: "AtkinsonHyperlegible_700Bold" };

// Large text on Android grows more than its line height, which cuts off the bottom of letters like y.
// This gives the headings' letters room to draw, and takes up no space.
const roomBelow = { paddingBottom: 8, marginBottom: -8 };

export const text = StyleSheet.create({
  screenTitle: { fontFamily: "SourceSerif4_700Bold", fontSize: 22, lineHeight: 28, ...roomBelow },
  sectionTitle: {
    fontFamily: "SourceSerif4_600SemiBold",
    fontSize: 24,
    lineHeight: 32,
    ...roomBelow,
  },
  itemTitle: { ...bold, fontSize: 20, lineHeight: 28 },
  itemTitleQuiet: { ...regular, fontSize: 20, lineHeight: 28 },
  body: { ...regular, fontSize: 18, lineHeight: 28 },
  bodyBold: { ...bold, fontSize: 18, lineHeight: 28 },
  detail: { ...regular, fontSize: 16, lineHeight: 24 },
  detailBold: { ...bold, fontSize: 16, lineHeight: 24 },
});
