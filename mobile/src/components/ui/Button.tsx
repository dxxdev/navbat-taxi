
import { useMemo } from "react";
import type { ComponentProps } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { Button as PaperButton } from "react-native-paper";

import { colors, fontFamily, layout, radius, type } from "@/core/tokens";

type ButtonVariant = "primary" | "secondary" | "outlined" | "text" | "danger";
type ButtonSize = "small" | "medium" | "large";

type PaperButtonProps = ComponentProps<typeof PaperButton>;

export type ButtonProps = Omit<
  PaperButtonProps,
  "mode" | "buttonColor" | "textColor" | "contentStyle" | "labelStyle" | "compact"
> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  variant = "primary",
  size = "medium",
  fullWidth = false,
  loading = false,
  disabled = false,
  icon,
  style,
  children,
  ...props
}: ButtonProps) {
  const palette = useMemo(() => {
    switch (variant) {
      case "secondary":
        return {
          mode: "contained" as const,
          background: colors.tint,
          foreground: colors.pressed,
        };
      case "outlined":
        return {
          mode: "outlined" as const,
          background: colors.surface,
          foreground: colors.primary,
        };
      case "text":
        return {
          mode: "text" as const,
          background: "transparent",
          foreground: colors.primary,
        };
      case "danger":
        return {
          mode: "contained" as const,
          background: colors.errorBg,
          foreground: colors.error,
        };
      default:
        return {
          mode: "contained" as const,
          background: colors.primary,
          foreground: colors.surface,
        };
    }
  }, [variant]);

  const buttonHeight =
    size === "small" ? 44 : size === "large" ? 56 : layout.buttonHeight;

  const isDisabled = disabled || loading;

  return (
    <PaperButton
      {...props}
      mode={palette.mode}
      buttonColor={isDisabled ? colors.disabled : palette.background}
      textColor={isDisabled ? colors.disabledInk : palette.foreground}
      loading={loading}
      disabled={isDisabled}
      icon={icon ?? (variant === "danger" ? "alert-circle-outline" : undefined)}
      compact={false}
      contentStyle={{
        height: buttonHeight,
        paddingHorizontal: 20,
      }}
      labelStyle={{
        fontFamily: fontFamily.semiBold,
        fontSize: type.button.fontSize,
        lineHeight: type.button.lineHeight,
        letterSpacing: type.button.letterSpacing,
      }}
      style={[
        {
          borderRadius: radius.md,
          alignSelf: fullWidth ? "stretch" : "auto",
          borderColor:
            variant === "outlined" ? colors.outline : "transparent",
        },
        style,
      ]}
    >
      {children}
    </PaperButton>
  );
}

export default Button;
