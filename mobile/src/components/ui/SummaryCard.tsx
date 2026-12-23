import { StyleSheet, Text, View } from "react-native";

import { SectionCard } from "@/components/ui/SectionCard";
import { colors, fontFamily, spacing } from "@/core/tokens";

export type SummaryRow = { label: string; value: string };

type Props = {
  title?: string;
  /** Guruhlar ingichka chiziq bilan ajratiladi */
  groups: SummaryRow[][];
  /** Oxirgi chiziqdan keyingi urg'uli matn (masalan, "Naqd to‘lov") */
  footer?: string;
};

// "Yorliq — qiymat" qatorlari kartasi
export function SummaryCard({ title, groups, footer }: Props) {
  return (
    <SectionCard title={title}>
      {groups.map((rows, gi) => (
        <View key={gi} style={styles.group}>
          {gi > 0 ? <View style={styles.divider} /> : null}
          {rows.map((r) => (
            <View key={r.label} style={styles.row}>
              <Text style={styles.label}>{r.label}</Text>
              <Text style={styles.value}>{r.value}</Text>
            </View>
          ))}
        </View>
      ))}
      {footer ? (
        <>
          <View style={styles.divider} />
          <Text style={styles.footer}>{footer}</Text>
        </>
      ) : null}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm + 2 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  label: {
    flexShrink: 1,
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.muted,
  },
  value: {
    flexShrink: 1,
    textAlign: "right",
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    lineHeight: 24,
    color: colors.ink,
  },
  divider: { height: 1.5, backgroundColor: colors.divider, marginBottom: spacing.sm },
  footer: { fontFamily: fontFamily.semiBold, fontSize: 18, lineHeight: 26, color: colors.primary },
});