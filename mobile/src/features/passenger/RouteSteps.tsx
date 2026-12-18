import { StyleSheet, Text, View } from "react-native";

import { colors, fontFamily, radius, spacing } from "@/core/tokens";
import { strings } from "@/l10n/strings";

export type StepStatus = "active" | "idle" | "done";
type Step = { label: string; status: StepStatus };

// Figma: 01 Shahar / 02 Vokzal / 03 Yo'nalish qadamlari
const TONES: Record<StepStatus, { bg: string; border: string; kicker: string; title: string }> = {
  active: { bg: colors.hero, border: colors.hero, kicker: colors.signal, title: colors.surface },
  idle: { bg: colors.surface, border: colors.divider, kicker: colors.primary, title: colors.ink },
  done: { bg: colors.tint, border: colors.tint, kicker: colors.primary, title: colors.primary },
};

export function RouteSteps({ steps }: { steps: Step[] }) {
  return (
    <View style={styles.row}>
      {steps.map((s, i) => {
        const t = TONES[s.status];
        const kicker = s.status === "done" ? strings.picker.stepDone : String(i + 1).padStart(2, "0");
        return (
          <View
            key={s.label}
            accessible
            accessibilityLabel={`${kicker}, ${s.label}`}
            style={[styles.tile, { backgroundColor: t.bg, borderColor: t.border }]}
          >
            <Text style={[styles.kicker, { color: t.kicker }]} numberOfLines={1}>
              {kicker}
            </Text>
            <Text style={[styles.title, { color: t.title }]} numberOfLines={1}>
              {s.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  tile: {
    flex: 1,
    minHeight: 56,
    justifyContent: "center",
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1.5,
  },
  kicker: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  title: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    lineHeight: 24,
  },
});