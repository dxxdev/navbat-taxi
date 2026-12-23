import { StyleSheet, View } from "react-native";
import { ActivityIndicator } from "react-native-paper";

import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { spacing } from "@/core/tokens";
import { strings } from "@/l10n/strings";

export type MissingStatus = "loading" | "error" | "gone";

// Mashina yozuvi topilmaganda sababi: yuklanmoqda / xato / navbatdan chiqib ketgan
export function missingStatus(q: { isLoading: boolean; isError: boolean; data?: unknown }): MissingStatus {
  if (q.isLoading) return "loading";
  return q.isError && !q.data ? "error" : "gone";
}

type Props = {
  status: MissingStatus;
  errorText?: string;
  onRetry: () => void;
  onToQueue: () => void;
};

export function EntryState({ status, errorText, onRetry, onToQueue }: Props) {
  if (status === "loading") {
    return <ActivityIndicator size="large" style={styles.loader} accessibilityLabel={strings.common.loading} />;
  }
  if (status === "error") {
    return (
      <View style={styles.box}>
        <Banner tone="error" title={strings.queue.errorTitle} text={errorText ?? strings.errors.UNKNOWN} />
        <Button variant="outlined" size="large" fullWidth onPress={onRetry}>
          {strings.common.retry}
        </Button>
      </View>
    );
  }
  return (
    <View style={styles.box}>
      <Banner tone="warning" title={strings.passenger.entryGoneTitle} text={strings.passenger.entryGoneText} />
      <Button variant="primary" size="large" fullWidth onPress={onToQueue}>
        {strings.flow.toQueue}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: 48 },
  box: { gap: spacing.md },
});