import { StyleSheet, Text, View } from "react-native";

import { colors, fontFamily, radius, spacing } from "@/core/tokens";

import { CheckMark, WarningOutline, type IconProps } from "@/components/icons";
import type { ComponentType } from "react";
// (StyleSheet, Text, View importlari o'zgarmaydi)

export type BannerTone = "success" | "warning" | "error";

const PALETTE: Record<
  BannerTone,
  { bg: string; fg: string; Glyph: ComponentType<IconProps> }
> = {
  success: { bg: colors.successBg, fg: colors.success, Glyph: CheckMark },
  warning: { bg: colors.warningBg, fg: colors.warning, Glyph: WarningOutline },
  error: { bg: colors.errorBg, fg: colors.error, Glyph: WarningOutline },
};

type Props = { tone: BannerTone; title: string; text?: string };

// Sarlavha + izohli xabar bloki (ikonka rangdan tashqari ham holatni bildiradi)
export function Banner({ tone, title, text }: Props) {
  const p = PALETTE[tone];
  return (
    <View
      style={[styles.root, { backgroundColor: p.bg }]}
      accessibilityRole={tone === "success" ? undefined : "alert"}
      accessibilityLiveRegion={tone === "success" ? "polite" : "assertive"}
    >
      <View style={styles.icon} importantForAccessibility="no-hide-descendants">
        <p.Glyph size={tone === "success" ? 18 : 24} color={p.fg} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, { color: p.fg }]}>{title}</Text>
        {text ? (
          <Text style={[styles.text, { color: p.fg }]}>{text}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  icon: { width: 28, alignItems: "center", paddingTop: 4 },
  body: { flex: 1, gap: 2 },
  title: { fontFamily: fontFamily.semiBold, fontSize: 18, lineHeight: 26 },
  text: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24 },
});
