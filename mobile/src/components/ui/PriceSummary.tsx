import { StyleSheet, Text, View } from "react-native";

import { SectionCard } from "@/components/ui/SectionCard";
import { formatSom } from "@/core/format";
import { colors, fontFamily, spacing } from "@/core/tokens";
import { strings } from "@/l10n/strings";

const f = strings.flow;

type Props = {
  farePerSeat: number;
  seats: number;
  /** Naqd to‘lovdan keyingi izoh, masalan "Haydovchiga to‘laysiz" */
  note?: string;
};

// Narx hisobi: bir o'rindiq narxi, jami va to'lov turi
export function PriceSummary({ farePerSeat, seats, note }: Props) {
  return (
    <SectionCard>
      <View style={styles.row}>
        <Text style={styles.muted}>{f.seatPrice}</Text>
        <Text style={styles.semi}>{formatSom(farePerSeat)}</Text>
      </View>
      <View style={styles.divider} />
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>{f.total(seats)}</Text>
        <Text style={styles.totalValue}>{formatSom(farePerSeat * seats)}</Text>
      </View>
      <Text style={styles.cashLine}>
        <Text style={styles.cash}>{f.cash}</Text>
        {note ? <Text style={styles.note}>{`  ·  ${note}`}</Text> : null}
      </Text>
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  muted: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
  semi: { fontFamily: fontFamily.semiBold, fontSize: 16, lineHeight: 24, color: colors.ink },
  divider: { height: 1.5, backgroundColor: colors.divider },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  totalLabel: { flexShrink: 1, fontFamily: fontFamily.semiBold, fontSize: 18, lineHeight: 26, color: colors.ink },
  totalValue: {
    fontFamily: fontFamily.bold,
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.8,
    color: colors.primary,
  },
  cashLine: { lineHeight: 26 },
  cash: { fontFamily: fontFamily.semiBold, fontSize: 18, color: colors.primary },
  note: { fontFamily: fontFamily.regular, fontSize: 16, color: colors.muted },
});