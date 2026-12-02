import { useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter, type Href } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Snackbar,
  Text,
  useTheme,
} from "react-native-paper";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ScreenContainer } from "@/components/ScreenContainer";
import { useSession } from "@/core/auth";
import { getErrorMessage } from "@/core/errors";
import { formatSom } from "@/core/format";
import { useCountdown } from "@/core/useCountdown";
import {
  cancelBooking,
  queryErrorText,
  useActiveBooking,
  useLatestBooking,
  type LatestBooking,
  type PassengerBooking,
} from "@/data/passenger";
import { queryKeys } from "@/data/queryKeys";
import { strings } from "@/l10n/strings";
import { LiveDot } from "@/components/LiveDot";
import { useRouteQueueRealtime, useUserEvents } from "@/core/realtime";

const s = strings.passenger;
const RECENT_MS = 10 * 60 * 1000; // shu vaqtdan eski yakuniy natija qayta ko'rsatilmaydi

type Outcome =
  | "expired"
  | "seated"
  | "driverGone"
  | "cancelled"
  | "byPassenger";

// Yakuniy holat. Cron kechiksa band 'active' bo'lib qoladi, lekin muddati o'tgan
// (get_active_booking uni null qaytargan), shuning uchun u ham "tugadi" hisoblanadi.
function outcomeOf(b: LatestBooking): Outcome {
  if (b.status === "seated") return "seated";
  if (b.status === "expired" || b.status === "active") return "expired";
  if (
    b.cancel_reason === "driver_departed" ||
    b.cancel_reason === "driver_left"
  ) {
    return "driverGone";
  }
  if (b.cancel_reason === "passenger") return "byPassenger";
  return "cancelled";
}

const OUTCOME_TEXT: Record<Exclude<Outcome, "byPassenger">, string> = {
  expired: s.resultExpired,
  seated: s.resultSeated,
  driverGone: s.resultDriverGone,
  cancelled: s.resultCancelled,
};

export default function BookingScreen() {
  const theme = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const { session } = useSession();
  const userId = session?.user.id;

  const active = useActiveBooking();
  const booking = active.data;

  // Oxirgi ko'rilgan faol band (natija ekrani uchun: marshrut va "ko'rilgan" belgisi).
  // Render paytida state'ni moslashtirish (React tavsiya qilgan usul).
  const [last, setLast] = useState<PassengerBooking | null>(null);
  if (booking && booking !== last) setLast(booking);
  // Shaxsiy hodisalar (hold bo'ldi / muddati tugadi / mashina chiqdi) va navbat o'rni o'zgarishi
  const userLive = useUserEvents(userId);
  useRouteQueueRealtime(booking?.entry.route_id, [
    queryKeys.passenger.activeBooking(userId),
  ]);

  const [leaving, setLeaving] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [snack, setSnack] = useState<string | null>(null);

  // Taymer: serverdan kelgan seconds_left asosida (qurilma soatiga ishonilmaydi)
  const expiresAt = useMemo(
    () =>
      booking
        ? new Date(
            active.dataUpdatedAt + booking.seconds_left * 1000,
          ).toISOString()
        : null,
    [booking, active.dataUpdatedAt],
  );

  // 0 ga yetganda serverdan so'raymiz; 1.2 s kechiktiramiz (seconds_left pastga
  // yaxlitlangani uchun server hali "faol" deb javob berishi mumkin)
  const expireTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onExpire = () => {
    if (expireTimer.current) return;
    expireTimer.current = setTimeout(() => {
      expireTimer.current = null;
      void active.refetch();
    }, 1200);
  };
  useEffect(
    () => () => {
      if (expireTimer.current) clearTimeout(expireTimer.current);
    },
    [],
  );
  const { label, expired } = useCountdown(expiresAt, onExpire);

  // Faol band yo'q (null): yakuniy holatni bookings jadvalidan o'qiymiz
  const latest = useLatestBooking(booking === null && !leaving);

  const goChoose = () => {
    const routeId = last?.entry.route_id;
    router.replace(
      (routeId ? `/passenger/queue/${routeId}` : "/passenger") as Href,
    );
  };

  const onCall = async (phone: string) => {
    try {
      await Linking.openURL(`tel:${phone}`);
    } catch {
      setSnack(`${s.callFailed} ${phone}`);
    }
  };

  async function onCancelConfirmed() {
    if (!booking) return;
    setCancelling(true);
    try {
      await cancelBooking(booking.booking_id);
      setCancelOpen(false);
      setLeaving(true); // natija oqimi ishga tushmasin
      // Bosh ekran faol band deb qayta yo'naltirmasligi uchun keshni null qilamiz
      qc.setQueryData(queryKeys.passenger.activeBooking(userId), null);
      router.replace("/passenger");
    } catch (e) {
      setCancelOpen(false);
      setCancelling(false);
      setSnack(getErrorMessage(e));
      void active.refetch(); // masalan, band allaqachon tugagan bo'lishi mumkin
    }
  }

  // ---- Holatlar ----
  let body;

  if (
    leaving ||
    active.isLoading ||
    (booking === undefined && !active.isError)
  ) {
    body = <ActivityIndicator size="large" style={styles.loader} />;
  } else if (booking === undefined) {
    body = (
      <View style={styles.gap}>
        <Text variant="bodyLarge">{queryErrorText(active.error)}</Text>
        <Button
          mode="contained"
          contentStyle={styles.btn}
          onPress={() => void active.refetch()}
        >
          {strings.common.retry}
        </Button>
      </View>
    );
  } else if (booking) {
    body = (
      <View style={styles.gap}>
        <View style={styles.timerBox}>
          <Text variant="titleMedium">{s.timeLeft}</Text>
          <Text
            variant="displayLarge"
            style={{
              fontWeight: "700",
              color: expired ? theme.colors.error : theme.colors.primary,
            }}
          >
            {expired ? s.timeUp : label}
          </Text>
        </View>

        <Card mode="outlined">
          <Card.Content style={styles.cardGap}>
            <Text variant="titleMedium">
              {`${booking.vehicle.model} · ${booking.vehicle.color} · ${booking.vehicle.plate_number ?? "—"}`}
            </Text>
            <Text variant="bodyLarge">{`${s.driver}: ${booking.driver.name ?? "—"}`}</Text>
            <Text variant="bodyLarge">{`${s.seatsBooked}: ${booking.seats}`}</Text>
            <Text variant="bodyLarge">
              {`${s.queuePositionLabel}: ${
                booking.queue_position !== null
                  ? s.queuePosition(booking.queue_position)
                  : "—"
              }`}
            </Text>
            <Text variant="titleLarge">{formatSom(booking.total_fare)}</Text>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              {s.payCash}
            </Text>
          </Card.Content>
        </Card>

        {booking.driver.phone ? (
          <Button
            mode="outlined"
            icon="phone"
            contentStyle={styles.btn}
            onPress={() => void onCall(booking.driver.phone as string)}
          >
            {s.call}
          </Button>
        ) : null}
        <Button
          mode="outlined"
          textColor={theme.colors.error}
          contentStyle={styles.btn}
          disabled={cancelling}
          onPress={() => setCancelOpen(true)}
        >
          {s.cancelBooking}
        </Button>
      </View>
    );
  } else if (latest.isPending || latest.isFetching) {
    // booking === null: yakuniy holat o'qilmoqda
    body = <ActivityIndicator size="large" style={styles.loader} />;
  } else {
    const b = latest.data;
    const outcome = b ? outcomeOf(b) : null;
    // Bu ekranda faol band ko'rilgan bo'lsa yoki band yaqinda yopilgan bo'lsa ko'rsatamiz
    const endedAt = b ? Date.parse(b.closed_at ?? b.expires_at) : 0;
    const recent =
      !!last || (!!b && latest.dataUpdatedAt - endedAt < RECENT_MS);

    if (!b || !outcome || outcome === "byPassenger" || !recent) {
      return <Redirect href="/passenger" />;
    }
    body = (
      <View style={styles.gap}>
        <Text variant="headlineSmall">{OUTCOME_TEXT[outcome]}</Text>
        <Button
          mode="contained"
          contentStyle={styles.btn}
          onPress={
            outcome === "seated" ? () => router.replace("/passenger") : goChoose
          }
        >
          {outcome === "seated" ? s.ok : s.chooseAnother}
        </Button>
      </View>
    );
  }

  return (
    <ScreenContainer>
      <View style={styles.titleRow}>
        <Text variant="titleLarge" style={styles.flex}>
          {s.bookingTitle}
        </Text>
        <LiveDot connected={userLive.connected} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>{body}</ScrollView>

      <ConfirmDialog
        visible={cancelOpen}
        title={s.cancelTitle}
        message={s.cancelText}
        confirmLabel={s.cancelConfirm}
        cancelLabel={s.cancelKeep}
        loading={cancelling}
        onConfirm={() => void onCancelConfirmed()}
        onCancel={() => setCancelOpen(false)}
      />
      <Snackbar
        visible={snack !== null}
        onDismiss={() => setSnack(null)}
        duration={4000}
      >
        {snack ?? ""}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  title: { marginBottom: 12 },
  scroll: { paddingBottom: 24 },
  loader: { marginTop: 48 },
  gap: { gap: 16 },
  cardGap: { gap: 6 },
  timerBox: { alignItems: "center", gap: 4, paddingVertical: 16 },
  btn: { height: 56 }, // >= 52
});
