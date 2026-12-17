
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { ArrowBack } from "@/components/icons";
import { colors, fontFamily, spacing } from "@/core/tokens";

interface AppBarProps {
  title: string;
  onBack: () => void;
}

export function AppBar({ title, onBack }: AppBarProps) {
  return (
    <View style={styles.container}>
      <Pressable
        onPress={onBack}
        style={styles.backButton}
        accessibilityRole="button"
        accessibilityLabel="Orqaga qaytish"
        hitSlop={8}
      >
        <ArrowBack size={20} />
      </Pressable>

      <Text style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    backgroundColor: colors.surface,
  },

  backButton: {
    width: 40,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    fontFamily: fontFamily.semiBold,
    fontSize: 20,
    color: colors.ink,
  },
});
