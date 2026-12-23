import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fontFamily, radius, spacing } from "@/core/tokens";
import { CheckMark } from "../icons";

export type PillOption<T extends string | number> = {
  value: T;
  label: string;
  disabled?: boolean;
};

type PillProps = {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
};

// Bitta tanlanadigan "tabletka": oddiy / tanlangan (✓) / nofaol
export function OptionPill({
  label,
  selected,
  disabled = false,
  onPress,
}: PillProps) {
  const active = selected && !disabled;
  const tone = disabled
    ? styles.disabled
    : active
      ? styles.selected
      : styles.idle;
  const textColor = disabled
    ? colors.disabledInk
    : active
      ? colors.primary
      : colors.ink;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      style={[styles.pill, tone]}
    >
      {active ? <CheckMark size={14} color={colors.primary} /> : null}
      <Text style={[styles.text, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

type GroupProps<T extends string | number> = {
  options: readonly PillOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
};

// Bir qatorda bir nechta tabletka; bittasi tanlanadi
export function OptionPillGroup<T extends string | number>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: GroupProps<T>) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={styles.row}
    >
      {options.map((o) => (
        <OptionPill
          key={String(o.value)}
          label={o.label}
          selected={o.value === value}
          disabled={o.disabled}
          onPress={() => onChange(o.value)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  pill: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 64,
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 2,
  },
  idle: { backgroundColor: colors.surface, borderColor: colors.outline },
  selected: { backgroundColor: colors.tint, borderColor: colors.primary },
  disabled: { backgroundColor: colors.disabled, borderColor: colors.divider },
  text: { fontFamily: fontFamily.semiBold, fontSize: 18, lineHeight: 26 },
});
