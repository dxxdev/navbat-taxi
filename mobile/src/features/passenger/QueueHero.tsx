import { StyleSheet, Text, View } from "react-native";

import { ArrowRightIcon, ClockIcon, RouteIcon } from "@/components/icons";
import { colors, fontFamily, radius, spacing } from "@/core/tokens";

type Props = {
  station: string;
  origin?: string;
  destination: string;
  /** Masalan: "Yangilandi: Bugun, 09:40" */
  meta: string;
};

// To'q sarlavha kartasi: vokzal, yo'nalish va yangilanish vaqti
export function QueueHero({ station, origin, destination, meta }: Props) {
  return (
    <View
      style={styles.root}
      accessible
      accessibilityLabel={`${station}. ${origin ? `${origin} dan ` : ""}${destination}. ${meta}`}
    >
      <View style={styles.row}>
        <RouteIcon size={22} color={colors.signal} />
        <Text style={styles.station} numberOfLines={1}>
          {station}
        </Text>
      </View>

      <View style={styles.titleRow}>
        {origin ? (
          <>
            <Text style={styles.title}>{origin}</Text>
            <ArrowRightIcon size={28} color={colors.surface} />
          </>
        ) : null}
        <Text style={styles.title}>{destination}</Text>
      </View>

      <View style={styles.row}>
        <ClockIcon size={22} color={colors.tint} />
        <Text style={styles.meta}>{meta}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.hero,
    borderRadius: radius.xl,
    padding: spacing.lg - 4,
    gap: spacing.sm + 4,
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  station: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 16,
    lineHeight: 24,
    color: colors.signal,
  },
  titleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: spacing.sm + 2,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.8,
    color: colors.surface,
  },
  meta: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.tint,
  },
});