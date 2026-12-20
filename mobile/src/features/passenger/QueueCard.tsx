import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { formatSom } from "@/core/format";
import { colors, fontFamily, radius, spacing } from "@/core/tokens";
import type { QueueItem, QueueStatus } from "@/data/passenger";
import { strings } from "@/l10n/strings";

const q = strings.queue;

// Holat belgisi: fon, matn va nuqta rangi
const PILLS: Record<QueueStatus, { label: string; bg: string; fg: string }> = {
  boarding: { label: q.statusBoarding, bg: colors.successBg, fg: colors.success },
  waiting: { label: q.statusWaiting, bg: colors.tint, fg: colors.primary },
  full: { label: q.statusFull, bg: colors.disabled, fg: colors.disabledInk },
};

type Props = {
  item: QueueItem;
  /** Saqlangan (eskirgan) ma'lumot: amallar o'chiq */
  stale?: boolean;
  onBook: (entryId: string) => void;
  onCall: (phone: string) => void;
};

export function QueueCard({ item, stale = false, onBook, onCall }: Props) {
  const noSeats = item.seats.free <= 0;
  const phone = item.driver.phone;
  const pill = PILLS[item.status];
  const position = String(item.queue_position).padStart(2, "0");

  return (
    <View
      style={styles.card}
      accessibilityLabel={`${position}. ${item.vehicle.model}, ${item.vehicle.color}. ${pill.label}`}
    >
      <View style={styles.topRow}>
        <View style={styles.position}>
          <Text style={styles.positionText}>{position}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: pill.bg }]}>
          <View style={[styles.dot, { backgroundColor: pill.fg }]} />
          <Text style={[styles.pillText, { color: pill.fg }]}>{pill.label}</Text>
        </View>
      </View>

      <View style={styles.titleRow}>
        <View style={styles.titleCol}>
          <Text style={styles.model} numberOfLines={2}>
            {item.vehicle.model}
          </Text>
          <Text style={styles.color}>{item.vehicle.color}</Text>
        </View>
        <View style={styles.plate}>
          <Text style={styles.plateText}>{item.vehicle.plate_number ?? "—"}</Text>
        </View>
      </View>

      <View style={styles.stats}>
        <View style={styles.statCol}>
          <Text style={styles.statLabel}>{q.seatsLabel}</Text>
          <Text style={[styles.statValue, noSeats && { color: colors.error }]}>
            {`${item.seats.free}/${item.seats.total}`}
          </Text>
        </View>
        <View style={[styles.statCol, styles.statRight]}>
          <Text style={styles.statLabel}>{q.fareLabel}</Text>
          <Text style={styles.statValue}>{formatSom(item.fare)}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        {phone ? (
          <View style={styles.flex}>
            <Button variant="outlined" size="large" fullWidth disabled={stale} onPress={() => onCall(phone)}>
              {q.call}
            </Button>
          </View>
        ) : null}
        <View style={styles.flex}>
          <Button
            variant="primary"
            size="large"
            fullWidth
            disabled={stale || noSeats}
            onPress={() => onBook(item.entry_id)}
          >
            {noSeats ? q.noSeats : q.book}
          </Button>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.divider,
    borderWidth: 1.5,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.md,
  },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  position: {
    minWidth: 64,
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.tint,
  },
  positionText: { fontFamily: fontFamily.semiBold, fontSize: 20, lineHeight: 28, color: colors.primary },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.full,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  pillText: { fontFamily: fontFamily.semiBold, fontSize: 16, lineHeight: 24 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm + 4 },
  titleCol: { flex: 1 },
  model: { fontFamily: fontFamily.bold, fontSize: 28, lineHeight: 36, letterSpacing: -0.4, color: colors.ink },
  color: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
  plate: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.divider,
    backgroundColor: colors.canvas,
  },
  plateText: { fontFamily: fontFamily.medium, fontSize: 18, lineHeight: 26, color: colors.ink },
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.canvas,
  },
  statCol: { gap: 2 },
  statRight: { alignItems: "flex-end" },
  statLabel: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
  statValue: { fontFamily: fontFamily.semiBold, fontSize: 24, lineHeight: 32, color: colors.ink },
  actions: { flexDirection: "row", gap: spacing.sm + 4 },
});