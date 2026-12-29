import { useFonts } from "expo-font";
import { Stack } from "expo-router";

import { useColors } from "../theme/colors";
import { fonts } from "../theme/text";

export default function Layout() {
  const colors = useColors();
  const [loaded, error] = useFonts(fonts);
  // If the fonts fail, the device's own font still works.
  if (!loaded && !error) return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.surface },
        // The status bar sits on navy in light and dark mode.
        statusBarStyle: "light",
      }}
    />
  );
}
