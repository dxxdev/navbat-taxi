import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, fontFamily, radius, spacing } from "@/core/tokens";

type Props = {
  icon: ReactNode;
  title: string;
  description: string;
};

// Figma: ikonka + sarlavha + izoh (tint fonda)
export function InfoCard({ icon, title, description }: Props) {
  return (
    <View style={styles.root} accessibilityLiveRegion="polite">
      <View style={styles.icon} importantForAccessibility="no-hide-descendants">
        {icon}
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.tint,
  },
  icon: { width: 28, alignItems: "center", justifyContent: "center" },
  content: { flex: 1, gap: 2 },
  title: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    lineHeight: 24,
    color: colors.primary,
  },
  description: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.primary,
  },
});