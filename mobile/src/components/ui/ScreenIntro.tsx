import { StyleSheet, Text, View } from "react-native";

import { colors, fontFamily, spacing, type } from "@/core/tokens";

type Props = { kicker: string; title: string; description: string };

// Ekran boshidagi: kichik yorliq + katta sarlavha + izoh
export function ScreenIntro({ kicker, title, description }: Props) {
  return (
    <View style={styles.root}>
      <Text style={styles.kicker}>{kicker}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  kicker: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.4,
    color: colors.primary,
  },
  title: { ...type.title, color: colors.ink },
  description: { ...type.body, color: colors.muted },
});