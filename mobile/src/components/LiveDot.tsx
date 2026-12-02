import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { strings } from "@/l10n/strings";

// Yashil nuqta = realtime ulangan, kulrang = zaxira rejim (polling)
export function LiveDot({ connected }: { connected: boolean }) {
  const label = connected ? strings.live.on : strings.live.off;
  return (
    <View style={styles.row} accessibilityLabel={label}>
      <View style={[styles.dot, { backgroundColor: connected ? "#16A34A" : "#9CA3AF" }]} />
      <Text variant="labelSmall" style={styles.text}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  text: { opacity: 0.7 },
});