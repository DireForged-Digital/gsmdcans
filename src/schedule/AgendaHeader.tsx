import { Image, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import checkerboard from "../../assets/images/checkerboard.png";
import seal from "../../assets/images/seal.png";
import { useColors } from "../theme/colors";
import { useLayout } from "../theme/layout";
import { text } from "../theme/text";

export function AgendaHeader() {
  const colors = useColors();
  const { isNarrow } = useLayout();
  const insets = useSafeAreaInsets();

  return (
    <View>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.header,
            paddingLeft: 16 + insets.left,
            paddingRight: 16 + insets.right,
          },
        ]}
      >
        {!isNarrow && <Image source={seal} alt="" aria-hidden style={styles.seal} />}
        <View style={styles.titles}>
          <Text role="heading" style={[text.screenTitle, { color: colors.onHeader }]}>
            National Specialty Schedule
          </Text>
          <Text style={[text.detail, { color: colors.onHeader }]}>All times Eastern</Text>
        </View>
      </View>
      <Image
        source={checkerboard}
        alt=""
        aria-hidden
        resizeMode="repeat"
        style={styles.checkerboard}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 80,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  seal: { width: 56, height: 56 },
  titles: { flex: 1 },
  checkerboard: { width: "100%", height: 16 },
});
