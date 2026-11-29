import { StyleSheet, View } from "react-native";
import { Button, Card, Chip, Text } from "react-native-paper";

import { formatSom } from "@/core/format";
import { strings } from "@/l10n/strings";
import { QueueItem, QueueStatus } from "@/data/passenger";

const s = strings.passenger;

const STATUS_LABEL: Record<QueueStatus, string> = {
  waiting: s.statusWaiting,
  boarding: s.statusBoarding,
  full: s.statusFull,
};

type Props = {
  item: QueueItem;
  onBook: (entryId: string) => void;
  onCall: (phone: string) => void;
};

export function QueueCard({ item, onBook, onCall }: Props) {
  const noSeats = item.seats.free <= 0;
  const phone = item.driver.phone;

  return (
    <Card mode="outlined" style={styles.card}>
      <Card.Content style={styles.content}>
        <View style={styles.top}>
          <Text variant="headlineSmall" style={styles.pos}>
            {item.queue_position}
          </Text>
          <View style={styles.info}>
            <Text variant="titleMedium">
              {`${item.vehicle.model} · ${item.vehicle.color} · ${item.vehicle.plate_number ?? "—"}`}
            </Text>
            <Text variant="bodyLarge">{`${s.free}: ${item.seats.free} / ${item.seats.total}`}</Text>
            <Text variant="titleMedium">{formatSom(item.fare)}</Text>
          </View>
          <Chip compact mode="outlined">
            {STATUS_LABEL[item.status]}
          </Chip>
        </View>

        <View style={styles.actions}>
          {phone ? (
            <Button
              mode="outlined"
              icon="phone"
              style={styles.flex}
              contentStyle={styles.btn}
              onPress={() => onCall(phone)}
            >
              {s.call}
            </Button>
          ) : null}
          <Button
            mode="contained"
            style={styles.flex}
            contentStyle={styles.btn}
            disabled={noSeats}
            onPress={() => onBook(item.entry_id)}
          >
            {noSeats ? s.noSeats : s.book}
          </Button>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12 },
  content: { gap: 12 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  pos: { fontWeight: "700", minWidth: 28 },
  info: { flex: 1, gap: 2 },
  actions: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
  btn: { height: 52 }, // >= 52
});