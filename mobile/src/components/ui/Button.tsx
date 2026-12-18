import { useState } from "react";
import { Pressable, StyleSheet, Text, ViewStyle, Platform } from "react-native";
import { ActivityIndicator, useTheme } from "react-native-paper";

type ButtonVariant = "primary" | "secondary" | "outlined" | "text" | "danger";

type ButtonSize = "small" | "medium" | "large";

interface ButtonProps {
  children: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  onPress?: () => void;
}

export function Button({
  children,
  variant = "primary",
  size = "medium",
  disabled = false,
  loading = false,
  fullWidth = false,
  onPress,
}: ButtonProps) {
  const theme = useTheme();

  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const isDisabled = disabled || loading;
  // Nofaol (yuklanmayotgan) tugma: kulrang fon va matn (Figma)
  const showDisabled = disabled && !loading;
  const isActive = !isDisabled && (isHovered || isPressed);

  const palettes = {
    primary: {
      background: theme.colors.primary,
      text: theme.colors.onPrimary,
      border: theme.colors.primary,
    },
    secondary: {
      background: theme.colors.secondaryContainer,
      text: theme.colors.onSecondaryContainer,
      border: theme.colors.secondaryContainer,
    },
    outlined: {
      background: isActive ? theme.colors.primary : "transparent",
      text: isActive ? theme.colors.onPrimary : theme.colors.primary,
      border: theme.colors.primary,
    },
    text: {
      background: isActive ? theme.colors.surfaceVariant : "transparent",
      text: theme.colors.primary,
      border: "transparent",
    },
    danger: {
      background: theme.colors.error,
      text: theme.colors.onError,
      border: theme.colors.error,
    },
  };

  const disabledPalette =
    variant === "text"
      ? {
          background: "transparent",
          text: theme.colors.onSurfaceDisabled,
          border: "transparent",
        }
      : {
          background: theme.colors.surfaceDisabled,
          text: theme.colors.onSurfaceDisabled,
          border: theme.colors.surfaceDisabled,
        };

  const currentColors = showDisabled ? disabledPalette : palettes[variant];

  const sizes = {
    small: {
      paddingVertical: 8,
      paddingHorizontal: 14,
      fontSize: 13,
      minHeight: 44,
      radius: 10,
    },
    medium: {
      paddingVertical: 12,
      paddingHorizontal: 20,
      fontSize: 15,
      minHeight: 48,
      radius: 12,
    },
    large: {
      paddingVertical: 16,
      paddingHorizontal: 24,
      fontSize: 16,
      minHeight: 52, // >= 52
      radius: 16,
    },
  };

  const currentSize = sizes[size];

  return (
    <Pressable
      disabled={isDisabled}
      onPress={onPress}
      onHoverIn={() => {
        if (!isDisabled) setIsHovered(true);
      }}
      onHoverOut={() => setIsHovered(false)}
      onPressIn={() => {
        if (!isDisabled) setIsPressed(true);
      }}
      onPressOut={() => setIsPressed(false)}
      style={[
        styles.button,
        {
          backgroundColor: currentColors.background,
          borderColor: currentColors.border,
          paddingVertical: currentSize.paddingVertical,
          paddingHorizontal: currentSize.paddingHorizontal,
          minHeight: currentSize.minHeight,
          borderRadius: currentSize.radius,
          width: fullWidth ? "100%" : undefined,
          opacity: loading ? 0.7 : 1,
          transform: [
            {
              scale: isPressed && !isDisabled ? 0.97 : 1,
            },
          ],
          cursor:
            Platform.OS === "web"
              ? isDisabled
                ? "not-allowed"
                : "pointer"
              : undefined,
        } as ViewStyle,
        variant === "outlined" && styles.outlined,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={currentColors.text} />
      ) : (
        <Text
          style={{
            color: currentColors.text,
            fontSize: currentSize.fontSize,
            fontWeight: "600",
          }}
        >
          {children}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    borderWidth: 1,
    overflow: "hidden",
  },
  outlined: {
    borderWidth: 1,
  },
});
