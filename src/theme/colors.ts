import { useColorScheme } from "react-native";

export type Colors = typeof light;

// From the sponsorship site's theme: https://sponsors-gsmdcans.com/
const light = {
  surface: "#fdfdfc",
  ink: "#16151c",
  muted: "#424144",
  line: "#dcd9d5",
  header: "#34456d",
  onHeader: "#fdfdfc",
  primary: "#34456d",
  onPrimary: "#fdfdfc",
  info: "#1d5fa8",
  infoBackground: "#e5eefa",
  card: "#ffffff",
  inProgress: "#1e6b34",
  inProgressCard: "#e6f4ea",
  endedCard: "#efedea",
  cancelled: "#b3261e",
  cancelledCard: "#fbe9e7",
};

const dark: Colors = {
  surface: "#16151c",
  ink: "#fdfdfc",
  muted: "#d4e2f4",
  line: "#5b6080",
  header: "#34456d",
  onHeader: "#fdfdfc",
  primary: "#9fb8e0",
  onPrimary: "#16151c",
  info: "#9cc3f0",
  infoBackground: "#16243a",
  card: "#2e3452",
  inProgress: "#8fd19e",
  inProgressCard: "#16301f",
  endedCard: "#22212a",
  cancelled: "#f2b8b5",
  cancelledCard: "#3c1a18",
};

export const palettes = { light, dark };

/** The colors for the device's light or dark setting. */
export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}
