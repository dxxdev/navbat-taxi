import { Children, type ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppBar } from "@/components/AppBar";
import { colors, spacing } from "@/core/tokens";

type Props = {
  title: string;
  onBack?: () => void;
  children: ReactNode;
  /** Pastki qotirilgan tugmalar paneli */
  footer?: ReactNode;
};

// Band qilish oqimi ekranlari uchun umumiy qobiq: AppBar + scroll + pastki panel.
// Web'da kontent kengligi 600 px bilan cheklanadi va markazlanadi.
export function FlowScreen({ title, onBack, children, footer }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.column}>
        <View style={styles.appBar}>
          <AppBar title={title} onBack={onBack} />
        </View>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </View>
    </SafeAreaView>
  );
}

// Yonma-yon tugmalar qatori (har biri teng kenglikda)
export function ButtonRow({ children }: { children: ReactNode }) {
  return (
    <View style={styles.buttonRow}>
      {Children.toArray(children).map((c, i) => (
        <View key={i} style={styles.cell}>
          {c}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: colors.canvas },
  column: {
    flex: 1,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    backgroundColor: colors.canvas,
  },
  appBar: { paddingHorizontal: spacing.md, backgroundColor: colors.surface },
  scroll: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.lg },
  footer: { padding: spacing.md, gap: spacing.sm, backgroundColor: colors.surface },
  buttonRow: { flexDirection: "row", gap: spacing.sm + 4 },
  cell: { flex: 1 },
});