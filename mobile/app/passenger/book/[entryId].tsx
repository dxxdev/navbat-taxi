import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { Redirect, useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  IconButton,
  Snackbar,
  Text,
  useTheme,
} from "react-native-paper";

import { InfoDialog } from "@/components/InfoDialog";
import { ScreenContainer } from "@/components/ScreenContainer";
import { Stepper } from "@/components/Stepper";
import { useSession } from "@/core/auth";
import { getErrorCode, getErrorMessage } from "@/core/errors";
import { formatSom } from "@/core/format";
import {
  bookSeat,
  queryErrorText,
  useBookingSettings,
  useRouteQueue,
} from "@/data/passenger";
import { queryKeys } from "@/data/queryKeys";
import { strings } from "@/l10n/strings";
import { useRouteQueueRealtime } from "@/core/realtime";
import { config } from "@/core/config";

const s = strings.passenger;
const TEST_WAITS = [1, 5]; // faqat sinov uchun (__DEV__)

export default function BookScreen() {
  const theme = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const { session } = useSession();
  const userId = session?.user.id;
  const { entryId, routeId } = useLocalSearchParams<{ entryId: string; routeId?: string }>();

  const queue = useRouteQueue(routeId);
    useRouteQueueRealtime(routeId);
  const settings = useBookingSettings();

  // Kalit ekran ochilganda BIR MARTA yaratiladi; qayta urinishlarda o'sha ishlatiladi
  const [idempotencyKey] = useState(() => randomUUID());

  const [seatsState, setSeatsState] = useState(1);
  const [waitState, setWaitState] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dialog, setDialog] = useState<null | "noSeats" | "gone">(null);
  const [snack, setSnack] = useState<string | null>(null);

  // routeId bo'lmasa (masalan, qo'lda ochilgan havola) mashinani topib bo'lmaydi
  if (!routeId) return <Redirect href="/passenger" />;

  const queuePath = `/passenger/queue/${routeId}` as Href;
  const goQueue = () => router.replace(queuePath);
  const goBack = () => (router.canGoBack() ? router.back() : goQueue());

  const item = queue.data?.items.find((i) => i.entry_id === entryId);

  // Variantlar: production'da 1 va 5 daqiqa yashiriladi
  const waitOptions = (settings.data?.waitOptions ?? []).filter(
    (m) => config.showTestWaits || !TEST_WAITS.includes(m),
  );
  const wait = waitState ?? (waitOptions.includes(15) ? 15 : (waitOptions[0] ?? null));

  const maxSeats = item
    ? Math.max(1, Math.min(4, settings.data?.maxSeats ?? 4, item.seats.free))
    : 1;
  const seats = Math.min(seatsState, maxSeats);
  const total = item ? seats * item.fare : 0;

  async function submit() {
    if (!item || wait === null || submitting) return;
    setSubmitting(true);
    try {
      const booking = await bookSeat({
        queueEntryId: item.entry_id,
        seats,
        waitMinutes: wait,
        idempotencyKey,
      });
      // Faol band keshga yoziladi, shunda ekran miltillamaydi
      qc.setQueryData(queryKeys.passenger.activeBooking(userId), booking);
      router.replace("/passenger/booking");
    } catch (e) {
      const code = getErrorCode(e);
      if (code === "ALREADY_HAS_ACTIVE_BOOKING") {
        // Eski (null) kesh qolmasin: faol band ekrani qayta yuklaydi
        qc.removeQueries({ queryKey: queryKeys.passenger.activeBooking(userId) });
        router.replace("/passenger/booking");
        return;
      }
      setSubmitting(false);
      if (code === "SEATS_UNAVAILABLE") setDialog("noSeats");
      else if (code === "ENTRY_NOT_BOOKABLE") setDialog("gone");
      else setSnack(getErrorMessage(e));
    }
  }

  const header = (
    <View style={styles.titleRow}>
      <IconButton icon="arrow-left" accessibilityLabel={s.back} onPress={goBack} />
      <Text variant="titleLarge" style={styles.flex}>
        {s.bookTitle}
      </Text>
    </View>
  );

  let body;
  if (queue.isLoading || settings.isLoading) {
    body = <ActivityIndicator size="large" style={styles.loader} />;
  } else if ((queue.isError && !queue.data) || settings.isError) {
    body = (
      <View style={styles.gap}>
        <Text variant="bodyLarge">{queryErrorText(queue.error ?? settings.error)}</Text>
        <Button
          mode="contained"
          contentStyle={styles.btn}
          onPress={() => {
            void queue.refetch();
            void settings.refetch();
          }}
        >
          {strings.common.retry}
        </Button>
      </View>
    );
  } else if (!submitting && (!item || item.seats.free <= 0)) {
    // Mashina yo'q bo'lib qolgan yoki joy tugagan
    body = (
      <View style={styles.gap}>
        <Text variant="titleMedium">{item ? s.noSeatsTitle : s.entryGoneTitle}</Text>
        <Text variant="bodyLarge">{item ? s.noSeatsText : s.entryGoneText}</Text>
        <Button mode="contained" contentStyle={styles.btn} onPress={goQueue}>
          {s.toQueue}
        </Button>
      </View>
    );
  } else if (item) {
    body = (
      <View style={styles.gap}>
        {/* Mashinaning qisqa kartasi */}
        <Card mode="outlined">
          <Card.Content style={styles.cardGap}>
            <Text variant="titleMedium">
              {`${item.queue_position}-o'rin · ${item.vehicle.model} · ${item.vehicle.color}`}
            </Text>
            <Text variant="bodyLarge">{item.vehicle.plate_number ?? "—"}</Text>
            <Text variant="bodyMedium">
              {`${s.free}: ${item.seats.free} / ${item.seats.total} · ${s.farePerSeat}: ${formatSom(item.fare)}`}
            </Text>
          </Card.Content>
        </Card>

        <Stepper
          label={s.seatsCount}
          value={seats}
          min={1}
          max={maxSeats}
          onChange={setSeatsState}
        />

        <View style={styles.gap}>
          <Text variant="titleMedium">{s.waitTime}</Text>
          <View style={styles.chips}>
            {waitOptions.map((m) => (
              <Chip
                key={m}
                selected={m === wait}
                mode="outlined"
                style={styles.chip}
                onPress={() => setWaitState(m)}
              >
                {s.minutes(m) + (config.showTestWaits && TEST_WAITS.includes(m) ? ` · ${s.testBadge}` : "")}
              </Chip>
            ))}
          </View>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {s.waitHint}
          </Text>
        </View>

        <View style={styles.cardGap}>
          <Text variant="titleMedium">{s.totalFare}</Text>
          <Text variant="headlineMedium">{formatSom(total)}</Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {s.payCash}
          </Text>
        </View>

        <Button
          mode="contained"
          contentStyle={styles.btn}
          loading={submitting}
          disabled={submitting || wait === null}
          onPress={submit}
        >
          {s.confirmBook}
        </Button>
      </View>
    );
  }

  return (
    <ScreenContainer>
      {header}
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {body}
      </ScrollView>

      <InfoDialog
        visible={dialog === "noSeats"}
        title={s.noSeatsTitle}
        message={s.noSeatsText}
        buttonLabel={s.toQueue}
        onClose={goQueue}
      />
      <InfoDialog
        visible={dialog === "gone"}
        title={s.entryGoneTitle}
        message={s.entryGoneText}
        buttonLabel={s.toQueue}
        onClose={goQueue}
      />
      <Snackbar visible={snack !== null} onDismiss={() => setSnack(null)} duration={5000}>
        {snack ?? ""}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 8 },
  scroll: { paddingBottom: 24 },
  loader: { marginTop: 48 },
  gap: { gap: 16 },
  cardGap: { gap: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 40 },
  btn: { height: 56 }, // >= 52
});