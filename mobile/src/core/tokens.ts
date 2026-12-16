// Dizayn tokenlari. Manba: Figma "NavbatTaxi · 01 Asoslar" (o'zgaruvchilar).
// Figma nomlari izohda ko'rsatilgan, kodda inglizcha identifikatorlar.

export const colors = {
  primary: "#006B56", // Rang/Primary
  pressed: "#005442", // Rang/Pressed
  tint: "#DDF3EB", // Rang/Tint (tanlangan holat foni)
  signal: "#8EF0C7", // Rang/Signal (to'q fonda urg'u)
  hero: "#102E26", // Rang/Hero (to'q sirt)
  ink: "#142621", // Rang/Ink (asosiy matn)
  muted: "#4F625A", // Rang/Muted (ikkilamchi matn)
  canvas: "#F4F7F5", // Rang/Canvas (ekran foni)
  surface: "#FFFFFF", // Rang/Surface
  outline: "#778982", // Rang/Outline (boshqaruv chegarasi)
  divider: "#D6E0DB", // Rang/Divider
  disabled: "#E8EEEA", // Rang/Disabled
  disabledInk: "#53675D", // Rang/DisabledInk
  success: "#17633B",
  successBg: "#E6F5E9",
  warning: "#774800",
  warningBg: "#FFF0CF",
  error: "#A32B33",
  errorBg: "#FCEAED",
} as const;

// Oraliq: 8 px bazaviy qadam, 4 px — ixcham optik tuzatishlar uchun.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  x3: 48,
  x4: 64,
  x5: 80,
} as const;

export const radius = {
  none: 0,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

// Maket: telefon 360 px, 4 ustun, 16 px oraliq va chet.
export const layout = {
  mobileWidth: 360,
  mobileGutter: 16,
  mobileMargin: 16,
  // Web'da kontent 600 px bilan cheklanadi (loyiha qoidasi), Figma'dagi 1440 px to'r ishlatilmaydi.
  contentMaxWidth: 600,
  minTouchTarget: 44, // Figma: bosish maydoni kamida 44 × 44
  buttonHeight: 52, // loyiha qoidasi (>= 52); Figma'da 48
  focusRingWidth: 2,
} as const;

export const fontFamily = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semiBold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;

type TextStyleToken = {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
};

// Figma matn uslublari (NavbatTaxi / ...)
export const type = {
  cover: { fontFamily: fontFamily.bold, fontSize: 64, lineHeight: 72, letterSpacing: -3 }, // Muqova
  large: { fontFamily: fontFamily.bold, fontSize: 40, lineHeight: 48, letterSpacing: -1.2 }, // Yirik
  title: { fontFamily: fontFamily.bold, fontSize: 32, lineHeight: 40, letterSpacing: -0.8 }, // Sarlavha
  number: { fontFamily: fontFamily.semiBold, fontSize: 32, lineHeight: 40, letterSpacing: -0.8 }, // Raqam
  section: { fontFamily: fontFamily.semiBold, fontSize: 24, lineHeight: 32, letterSpacing: -0.4 }, // Bolim
  name: { fontFamily: fontFamily.semiBold, fontSize: 20, lineHeight: 28, letterSpacing: -0.2 }, // Nomi
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, letterSpacing: 0 }, // Matn
  compact: { fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20, letterSpacing: 0 }, // Ixcham
  button: { fontFamily: fontFamily.semiBold, fontSize: 14, lineHeight: 20, letterSpacing: 0 }, // Tugma
  caption: { fontFamily: fontFamily.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0 }, // Izoh
} satisfies Record<string, TextStyleToken>;

// Soyalar: Figma "01 Sirt", "02 Suzuvchi", "03 Qatlam". Rang #102E26, shaffoflik 10/14/20 %.
// RN'da shadowRadius ≈ Figma blur / 2; Android'da elevation ishlatiladi.
export const elevation = {
  surface: {
    shadowColor: colors.hero,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  floating: {
    shadowColor: colors.hero,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 6,
  },
  layer: {
    shadowColor: colors.hero,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
} as const;