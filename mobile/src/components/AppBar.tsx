import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

import { ArrowBack } from "@/components/icons";
import { colors, fontFamily, spacing } from "@/core/tokens";

interface AppBarProps {
  title: string;
  /** Berilmasa, orqaga tugmasi ko'rsatilmaydi (masalan, bosh sahifada) */
  onBack?: () => void;
  /** O'ng tomondagi element (masalan, "Kirish" havolasi) */
  right?: ReactNode;
}

export function AppBar({ title, onBack, right }: AppBarProps) {
  return (
    <View style={styles.container}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Orqaga qaytish"
          hitSlop={8}
        >
          <ArrowBack size={20} />
        </Pressable>
      ) : null}

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    backgroundColor: colors.surface,
  },

  backButton: {
    width: 40,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    flex: 1,
    fontFamily: fontFamily.semiBold,
    fontSize: 20,
    color: colors.ink,
  },
});
