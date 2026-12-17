import { useState } from "react";
import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  HelperText,
  Text,
  TextInput,
} from "react-native-paper";

import { colors, fontFamily, radius, spacing, type } from "@/core/tokens";

type TextInputProps = ComponentProps<typeof TextInput>;

interface InputProps extends Omit<
  TextInputProps,
  "mode" | "error" | "label" | "right"
> {
  label: string;
  helperText?: string;
  errorMessage?: string;
  required?: boolean;
  loading?: boolean;
  right?: TextInputProps["right"];
}

export function Input({
  label,
  helperText,
  errorMessage,
  required = false,
  loading = false,
  disabled = false,
  editable = true,
  right,
  style,
  contentStyle,
  outlineStyle,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const [focused, setFocused] = useState(false);

  const hasError = Boolean(errorMessage);
  const isDisabled = disabled || !editable || loading;
  const message = errorMessage ?? helperText;

  const backgroundColor = hasError
    ? colors.errorBg
    : isDisabled
      ? colors.disabled
      : focused
        ? colors.tint
        : colors.surface;

  const outlineColor = hasError
    ? colors.error
    : focused
      ? colors.primary
      : colors.outline;

  const textColor = hasError
    ? colors.error
    : isDisabled
      ? colors.disabledInk
      : focused
        ? colors.primary
        : colors.ink;

  const inputRight =
    right ??
    (loading ? (
      <View style={styles.indicator}>
        <ActivityIndicator size={22} color={colors.ink} />
      </View>
    ) : hasError ? (
      <TextInput.Icon icon="alert-outline" color={colors.error} />
    ) : undefined);

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.label,
          {
            color: hasError
              ? colors.error
              : focused
                ? colors.primary
                : colors.ink,
          },
        ]}
      >
        {label}
        {required ? " *" : ""}
      </Text>

      <TextInput
        {...props}
        mode="outlined"
        disabled={disabled}
        editable={loading ? false : editable}
        error={hasError}
        outlineColor={outlineColor}
        activeOutlineColor={outlineColor}
        textColor={textColor}
        placeholderTextColor={colors.muted}
        right={inputRight}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.input, { backgroundColor }, style]}
        contentStyle={[styles.content, contentStyle]}
        outlineStyle={[
          styles.outline,
          { borderColor: outlineColor },
          outlineStyle,
        ]}
      />

      {message ? (
        <HelperText
          type={hasError ? "error" : "info"}
          visible
          style={styles.helper}
        >
          {message}
        </HelperText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: spacing.xs,
  },
  label: {
    fontFamily: fontFamily.semiBold,
    fontSize: type.compact.fontSize,
    lineHeight: type.compact.lineHeight,
    marginBottom: spacing.sm,
  },
  input: {
    minHeight: 56,
  },
  content: {
    minHeight: 56,
    paddingHorizontal: spacing.md,
    fontFamily: type.name.fontFamily,
    fontSize: type.name.fontSize,
  },
  outline: {
    borderRadius: radius.sm,
  },
  indicator: {
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
  },
  helper: {
    marginTop: spacing.xs,
    marginBottom: 0,
    paddingHorizontal: 0,
    fontSize: type.caption.fontSize,
    lineHeight: type.caption.lineHeight,
  },
});
