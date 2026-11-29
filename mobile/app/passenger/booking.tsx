import { StyleSheet } from "react-native";
import { Text } from "react-native-paper";

import { ScreenContainer } from "@/components/ScreenContainer";
import { strings } from "@/l10n/strings";

// 14-qismda to'ldiriladi
export default function BookingPlaceholder() {
  return (
    <ScreenContainer style={styles.center}>
      <Text variant="bodyLarge">{strings.passenger.bookingPlaceholder}</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
});