import { StyleSheet, Text, View } from "react-native";

import { colors, fontFamily, radius, spacing, type } from "@/core/tokens";
import type { QueueStatus } from "@/data/passenger";

import { StatusPill } from "./StatusPill";
import { RouteIcon } from "@/components/icons";

type Props = {
  origin?: string;
  destination: string;
  /** Navbatdagi o'rin; null/undefined bo'lsa belgi ko'rsatilmaydi */
  position?: number | null;
  model: string;
  plate: string | null;
  color: string;
  /** Berilsa, pastda holat belgisi chiqadi */
  status?: QueueStatus;
  size?: "large" | "compact";
};

// To'q mashina kartasi: yo'nalish, № belgisi, rusumi, raqami va rangi
export function VehicleHero({
  origin,
  destination,
  position,
  model,
  plate,
  color,
  status,
  size = "compact",
}: Props) {
  const routeText = origin ? `${origin} → ${destination}` : destination;
  const spec = [plate, color].filter(Boolean).join(" · ");
  const badge = position ? `№ ${String(position).padStart(2, "0")}` : null;

  return (
    <View
      style={styles.root}
      accessible
      accessibilityLabel={[badge, routeText, model, spec].filter(Boolean).join(". ")}
    >
      <View style={styles.topRow}>
        <View style={styles.route}>
            <RouteIcon size={22} color={colors.signal}/>
          <Text style={styles.routeText} numberOfLines={1}>
            {routeText}
          </Text>
        </View>
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>

      <Text style={size === "large" ? styles.modelLarge : styles.modelCompact}>{model}</Text>
      <Text style={styles.spec}>{spec}</Text>

      {status ? (
        <View style={styles.pillRow}>
          <StatusPill status={status} />
        </View>
      ) : null}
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
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  route: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  routeText: { flex: 1, fontFamily: fontFamily.medium, fontSize: 16, lineHeight: 24, color: colors.signal },
  badge: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.md,
    backgroundColor: colors.tint,
  },
  badgeText: { fontFamily: fontFamily.semiBold, fontSize: 18, lineHeight: 26, color: colors.primary },
  modelLarge: { ...type.title, color: colors.surface },
  modelCompact: { ...type.name, color: colors.surface },
  spec: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, color: colors.tint },
  pillRow: { alignSelf: "flex-start" },
});