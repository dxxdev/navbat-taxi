import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing, type } from "@/core/tokens";

type Props = { title?: string; children: ReactNode };

// Oq karta: ixtiyoriy sarlavha + ichki kontent
export function SectionCard({ title, children }: Props) {
  return (
    <View style={styles.card}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderWidth: 1.5,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.sm + 4,
  },
  title: { ...type.section, color: colors.ink },
});