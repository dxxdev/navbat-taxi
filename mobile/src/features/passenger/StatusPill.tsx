import { StyleSheet, Text, View } from "react-native";

import { colors, fontFamily, radius, spacing } from "@/core/tokens";
import type { QueueStatus } from "@/data/passenger";
import { strings } from "@/l10n/strings";

const q = strings.queue;

const PILLS: Record<QueueStatus, { label: string; bg: string; fg: string }> = {
  boarding: { label: q.statusBoarding, bg: colors.successBg, fg: colors.success },
  waiting: { label: q.statusWaiting, bg: colors.tint, fg: colors.primary },
  full: { label: q.statusFull, bg: colors.disabled, fg: colors.disabledInk },
};

export const statusLabel = (s: QueueStatus) => PILLS[s].label;

// Mashina holati belgisi: ● Kutmoqda / Yo'lovchi olmoqda / To'ldi
export function StatusPill({ status }: { status: QueueStatus }) {
  const p = PILLS[status];
  return (
    <View style={[styles.pill, { backgroundColor: p.bg }]}>
      <View style={[styles.dot, { backgroundColor: p.fg }]} />
      <Text style={[styles.text, { color: p.fg }]}>{p.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.full,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  text: { fontFamily: fontFamily.semiBold, fontSize: 16, lineHeight: 24 },
});