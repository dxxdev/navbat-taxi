import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ActivityIndicator } from "react-native-paper";

import { ChevronDown, WarningOutline } from "@/components/icons";
import { colors, fontFamily, radius, spacing } from "@/core/tokens";
import { strings } from "@/l10n/strings";

export type SelectOption = { value: string; label: string };

type Props = {
  label: string;
  placeholder: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  /** Berilsa, ochiq/yopiq holatini ota komponent boshqaradi */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  loading?: boolean;
  loadingText?: string;
  errorMessage?: string;
  emptyText?: string;
  /** Variantlar bir qatorda nechta ko'rinishi (uzun matnlar uchun 1) */
  columns?: 1 | 2;
};

type Tone = "default" | "open" | "disabled" | "error";

// Figma: "Tanlash maydoni" holatlari (Standart / Bosilgan / Nofaol / Xatolik)
const PALETTE: Record<Tone, { bg: string; border: string; text: string; label: string }> = {
  default: { bg: colors.surface, border: colors.outline, text: colors.ink, label: colors.ink },
  open: { bg: colors.tint, border: colors.primary, text: colors.primary, label: colors.primary },
  disabled: {
    bg: colors.disabled,
    border: colors.divider,
    text: colors.disabledInk,
    label: colors.muted,
  },
  error: { bg: colors.errorBg, border: colors.error, text: colors.error, label: colors.error },
};

export function Select({
  label,
  placeholder,
  options,
  value,
  onChange,
  open,
  onOpenChange,
  disabled = false,
  loading = false,
  loadingText,
  errorMessage,
  emptyText = strings.picker.empty,
  columns = 2,
}: Props) {
  const [innerOpen, setInnerOpen] = useState(false);

  const hasError = Boolean(errorMessage);
  const blocked = disabled || loading;
  const isOpen = (open ?? innerOpen) && !blocked;
  const selected = options.find((o) => o.value === value);

  const tone: Tone = hasError ? "error" : disabled ? "disabled" : isOpen ? "open" : "default";
  const p = PALETTE[tone];
  // Ochiq va xato holatda chegara qalinroq; ichki bo'shliq bilan kompensatsiya qilinadi
  const borderWidth = tone === "open" || tone === "error" ? 2 : 1.5;

  const text = loading && loadingText ? loadingText : (selected?.label ?? placeholder);

  function toggle() {
    if (blocked) return;
    const next = !isOpen;
    if (open === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  }

  function pick(next: string) {
    onChange(next);
    // Boshqariladigan rejimda keyingi holatni ota komponent hal qiladi
    if (open === undefined) setInnerOpen(false);
  }

  const pillBasis = columns === 2 ? "45%" : "100%";

  return (
    <View style={styles.root}>
      <Text style={[styles.label, { color: p.label }]}>{label}</Text>

      <Pressable
        onPress={toggle}
        disabled={blocked}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text}`}
        accessibilityState={{ expanded: isOpen, disabled: blocked, busy: loading }}
        style={[
          styles.field,
          {
            backgroundColor: p.bg,
            borderColor: p.border,
            borderWidth,
            paddingHorizontal: spacing.md - borderWidth + 1.5,
          },
        ]}
      >
        <Text style={[styles.fieldText, { color: p.text }]} numberOfLines={1}>
          {text}
        </Text>

        <View style={styles.icon} importantForAccessibility="no-hide-descendants">
          {loading ? (
            <ActivityIndicator size={20} color={colors.ink} />
          ) : hasError ? (
            <WarningOutline color={colors.error} />
          ) : (
            <ChevronDown color={p.text} />
          )}
        </View>
      </Pressable>

      {hasError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {errorMessage}
        </Text>
      ) : null}

      {isOpen ? (
        options.length === 0 ? (
          <Text style={styles.empty}>{emptyText}</Text>
        ) : (
          <View style={styles.pills}>
            {options.map((o) => {
              const isSelected = o.value === value;
              return (
                <Pressable
                  key={o.value}
                  onPress={() => pick(o.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.pill,
                    { flexBasis: pillBasis },
                    isSelected && styles.pillSelected,
                  ]}
                >
                  <Text style={[styles.pillText, isSelected && styles.pillTextSelected]}>
                    {o.label}
                  </Text>
                </Pressable>
              );
            })}
            {/* Toq sonli variantda oxirgisi butun qatorga cho'zilib ketmasligi uchun */}
            {columns === 2 && options.length % 2 === 1 ? (
              <View style={[styles.pill, styles.spacer, { flexBasis: pillBasis }]} />
            ) : null}
          </View>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: "100%", gap: spacing.sm },
  label: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    lineHeight: 24,
  },
  field: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
  },
  fieldText: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  icon: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  error: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.error,
  },
  empty: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  pills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  pill: {
    flexGrow: 1,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: colors.tint,
  },
  pillSelected: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
  },
  pillText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    lineHeight: 24,
    color: colors.ink,
    textAlign: "center",
  },
  pillTextSelected: { color: colors.primary },
  spacer: { backgroundColor: "transparent", borderColor: "transparent" },
});