import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { ActivityIndicator } from "react-native-paper";

import { CheckMark, WarningOutline } from "@/components/icons";
import { colors, fontFamily, radius, spacing } from "@/core/tokens";

// Figma: "Qisqa bildirishnoma" (ikonka va matn birga)
export type NoticeVariant = "default" | "pressed" | "disabled" | "loading" | "error";

type Props = {
  children: string;
  variant?: NoticeVariant;
  style?: StyleProp<ViewStyle>;
};

// Har bir holat uchun fon, matn/ikonka va chegara rangi
const PALETTE: Record<NoticeVariant, { bg: string; fg: string; border: string }> = {
  default: { bg: colors.successBg, fg: colors.success, border: "transparent" },
  pressed: { bg: colors.tint, fg: colors.primary, border: "transparent" },
  disabled: { bg: colors.disabled, fg: colors.disabledInk, border: "transparent" },
  loading: { bg: colors.tint, fg: colors.primary, border: "transparent" },
  // Xatolikni faqat rang bilan emas, ikonka va chegara bilan ham bildiramiz
  error: { bg: colors.errorBg, fg: colors.error, border: colors.error },
};

function NoticeIcon({ variant, color }: { variant: NoticeVariant; color: string }) {
  if (variant === "loading") return <ActivityIndicator size={20} color={color} />;
  if (variant === "error") return <WarningOutline color={color} />;
  return <CheckMark color={color} />;
}

export function Notice({ children, variant = "default", style }: Props) {
  const { bg, fg, border } = PALETTE[variant];
  const isError = variant === "error";

  return (
    <View
      // Xatolik ekran o'qigichlarga darhol e'lon qilinadi
      accessibilityRole={isError ? "alert" : undefined}
      accessibilityLiveRegion={isError ? "assertive" : "polite"}
      style={[styles.root, { backgroundColor: bg, borderColor: border }, style]}
    >
      <View style={styles.icon} importantForAccessibility="no-hide-descendants">
        <NoticeIcon variant={variant} color={fg} />
      </View>
      <Text style={[styles.text, { color: fg }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderRadius: radius.md,
    borderWidth: 1.5, // barcha holatda bir xil, shunda o'lcham sakramaydi
  },
  icon: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1, // uzun matn qatorga o'raladi
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    lineHeight: 24,
  },
});