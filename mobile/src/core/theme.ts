import { MD3LightTheme, configureFonts } from "react-native-paper";

import { colors, fontFamily, type } from "@/core/tokens";

// Har bir og'irlik alohida shrift oilasi: Android'da fontWeight custom oilada e'tiborga olinmaydi
const v = (t: {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
}) => ({ ...t, fontWeight: "400" as const });

// Paper variantlari -> Figma matn uslublari
const fonts = configureFonts({
  config: {
    displayLarge: v(type.large),
    displayMedium: v(type.large),
    displaySmall: v(type.number),
    headlineLarge: v(type.title),
    headlineMedium: v(type.section),
    headlineSmall: v(type.name),
    titleLarge: v(type.name),
    // Figma'da yo'q: Matn o'lchami, SemiBold (taxmin)
    titleMedium: v({ ...type.body, fontFamily: fontFamily.semiBold }),
    titleSmall: v(type.button),
    bodyLarge: v(type.body),
    bodyMedium: v(type.compact),
    bodySmall: v({ ...type.caption, fontFamily: fontFamily.regular }),
    labelLarge: v(type.button),
    labelMedium: v(type.caption),
    labelSmall: v(type.caption),
  },
});

export const theme = {
  ...MD3LightTheme,
  fonts,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    onPrimary: colors.surface,
    primaryContainer: colors.tint,
    onPrimaryContainer: colors.pressed,
    secondary: colors.muted,
    onSecondary: colors.surface,
    secondaryContainer: colors.tint,
    onSecondaryContainer: colors.ink,
    background: colors.canvas,
    onBackground: colors.ink,
    surface: colors.surface,
    onSurface: colors.ink,
    surfaceVariant: colors.disabled,
    onSurfaceVariant: colors.muted,
    surfaceDisabled: colors.disabled,
    onSurfaceDisabled: colors.disabledInk,
    outline: colors.outline,
    outlineVariant: colors.divider,
    error: colors.error,
    onError: colors.surface,
    errorContainer: colors.errorBg,
    onErrorContainer: colors.error,
    inverseSurface: colors.hero,
    inverseOnSurface: colors.surface,
    inversePrimary: colors.signal,
    backdrop: "rgba(16, 46, 38, 0.4)",
    elevation: {
      level0: "transparent",
      level1: colors.surface,
      level2: colors.surface,
      level3: colors.surface,
      level4: colors.surface,
      level5: colors.surface,
    },
  },
};