import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ActivityIndicator, ProgressBar } from "react-native-paper";

import { WarningOutline } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { colors, fontFamily, radius, spacing } from "@/core/tokens";

// ---------- Yuklanmoqda kartasi ----------
export function QueueLoadingCard({ text }: { text: string }) {
  return (
    <View style={styles.loadingCard} accessibilityLiveRegion="polite" accessibilityRole="progressbar">
      <View style={styles.loadingRow}>
        <ActivityIndicator size={24} color={colors.primary} />
        <Text style={styles.loadingText}>{text}</Text>
      </View>
      <ProgressBar indeterminate color={colors.primary} style={styles.progress} />
    </View>
  );
}

// ---------- Skeleton kartalar ----------
export function QueueSkeleton({ count = 2 }: { count?: number }) {
  return (
    <View style={styles.skeletonList} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.skeletonCard}>
          <View style={styles.skeletonRow}>
            <View style={[styles.block, { width: 64, height: 32 }]} />
            <View style={[styles.block, styles.pill]} />
          </View>
          <View style={[styles.block, { width: "55%", height: 24 }]} />
          <View style={[styles.block, { width: "100%", height: 52, borderRadius: radius.lg }]} />
          <View style={styles.skeletonRow}>
            <View style={[styles.block, styles.skeletonBtn]} />
            <View style={[styles.block, styles.skeletonBtn]} />
          </View>
        </View>
      ))}
    </View>
  );
}

// ---------- Saqlangan ma'lumot bannerida ogohlantirish ----------
export function StaleNotice({ title, text }: { title: string; text: string }) {
  return (
    <View style={styles.stale} accessibilityRole="alert">
      <View style={styles.staleIcon} importantForAccessibility="no-hide-descendants">
        <WarningOutline width={24} height={22} color={colors.warning} />
      </View>
      <View style={styles.staleBody}>
        <Text style={styles.staleTitle}>{title}</Text>
        <Text style={styles.staleText}>{text}</Text>
      </View>
    </View>
  );
}

// ---------- Xato / bo'sh holat kartasi ----------
type StateProps = {
  tone: "error" | "neutral";
  icon: ReactNode;
  title: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function QueueStateCard({ tone, icon, title, text, actionLabel, onAction }: StateProps) {
  const isError = tone === "error";
  const fg = isError ? colors.error : colors.ink;
  return (
    <View
      accessibilityRole={isError ? "alert" : undefined}
      style={[
        styles.stateCard,
        isError
          ? { backgroundColor: colors.errorBg, borderColor: colors.error }
          : { backgroundColor: colors.surface, borderColor: colors.divider },
      ]}
    >
      <View
        style={[styles.stateIcon, { backgroundColor: isError ? colors.surface : colors.tint }]}
        importantForAccessibility="no-hide-descendants"
      >
        {icon}
      </View>
      <Text style={[styles.stateTitle, { color: fg }]}>{title}</Text>
      <Text style={[styles.stateText, { color: isError ? colors.error : colors.muted }]}>{text}</Text>
      {actionLabel && onAction ? (
        <View style={styles.stateAction}>
          <Button variant="outlined" size="large" fullWidth onPress={onAction}>
            {actionLabel}
          </Button>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // loading
  loadingCard: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm + 4,
  },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm + 4 },
  loadingText: {
    flex: 1,
    fontFamily: fontFamily.semiBold,
    fontSize: 18,
    lineHeight: 26,
    color: colors.primary,
  },
  progress: { height: 8, borderRadius: 4, backgroundColor: colors.divider },

  // skeleton
  skeletonList: { gap: spacing.md },
  skeletonCard: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderWidth: 1.5,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.md,
  },
  skeletonRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm + 4 },
  block: { backgroundColor: colors.disabled, borderRadius: radius.md },
  pill: { width: 110, height: 24, borderRadius: radius.full },
  skeletonBtn: { flex: 1, height: 48, borderRadius: radius.lg },

  // stale
  stale: {
    flexDirection: "row",
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.warningBg,
  },
  staleIcon: { width: 28, alignItems: "center", paddingTop: 2 },
  staleBody: { flex: 1, gap: 2 },
  staleTitle: {
    fontFamily: fontFamily.semiBold,
    fontSize: 18,
    lineHeight: 26,
    color: colors.warning,
  },
  staleText: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.warning,
  },

  // state card
  stateCard: {
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm + 4,
  },
  stateIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  stateTitle: { fontFamily: fontFamily.bold, fontSize: 18, lineHeight: 26, textAlign: "center" },
  stateText: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, textAlign: "center" },
  stateAction: { width: "100%", paddingTop: spacing.xs },
});