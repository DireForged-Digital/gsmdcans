import { useWindowDimensions } from "react-native";

/** How much room there is, counting large text as less room. */
export function useLayout() {
  const { width, height, fontScale } = useWindowDimensions();
  const textWidth = width / fontScale;
  return {
    width,
    height,
    fontScale,
    /** Room for two columns. */
    isWide: textWidth >= 700,
    /** Too little room for two pieces of text side by side. */
    isNarrow: textWidth < 300,
  };
}
