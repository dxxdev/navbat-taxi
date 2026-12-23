import { Redirect, useRouter, type Href } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { ActivityIndicator } from "react-native-paper";

import { ButtonRow, FlowScreen } from "@/components/FlowScreen";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { PriceSummary } from "@/components/ui/PriceSummary";
import { SummaryCard } from "@/components/ui/SummaryCard";
import { bookingCode } from "@/core/bookingCode";
import { formatClock } from "@/core/dateTime";
import { colors, fontFamily, radius, spacing } from "@/core/tokens";
import { useDial } from "@/core/useDial";
import { useRouteInfo } from "@/data/catalog";
import { useActiveBooking } from "@/data/passenger";
import { VehicleHero } from "@/features/passenger/VehicleHero";
import { strings } from "@/l10n/strings";

const f = strings.flow;

// Bandlov yakuni: muvaffaqiyatli band qilingandan keyin
export default function BookedScreen() {
  const router = useRouter();
  const dial = useDial();
  const active = useActiveBooking();
  const booking = active.data;
  const route = useRouteInfo(booking?.entry.route_id);

  if (active.isLoading) {
    return (
      <FlowScreen title={f.doneTitle}>
        <ActivityIndicator size="large" style={styles.loader} accessibilityLabel={strings.common.loading} />
      </FlowScreen>
    );
  }
  if (!booking) return <Redirect href="/passenger" />;

  const toQueue = () => router.replace(`/passenger/queue/${booking.entry.route_id}` as Href);
  const phone = booking.driver.phone;

  return (
    <FlowScreen
      title={f.doneTitle}
      onBack={toQueue}
      footer={
        <>
          <ButtonRow>
            {phone ? (
              <Button variant="outlined" size="large" fullWidth onPress={() => void dial(phone)}>
                {f.call}
              </Button>
            ) : null}
            <Button variant="primary" size="large" fullWidth onPress={toQueue}>
              {f.toQueue}
            </Button>
          </ButtonRow>
          <Button variant="text" size="large" fullWidth onPress={() => router.replace("/passenger/booking")}>
            {f.viewTimer}
          </Button>
        </>
      }
    >
      <Banner
        tone="success"
        title={f.seatsBooked(booking.seats)}
        text={f.waitsUntil(formatClock(booking.expires_at))}
      />

      <VehicleHero
        origin={route.data?.stations?.cities?.name_uz}
        destination={route.data?.destination_name ?? ""}
        position={booking.queue_position}
        model={booking.vehicle.model}
        plate={booking.vehicle.plate_number}
        color={booking.vehicle.color}
      />

      <View style={styles.code}>
        <Text style={styles.codeLabel}>{f.codeLabel}</Text>
        <Text style={styles.codeValue} selectable>
          {bookingCode(booking.booking_id)}
        </Text>
      </View>

      <SummaryCard
        groups={[
          [
            { label: f.boardingPlace, value: route.data?.stations?.name ?? "—" },
            { label: f.routeRow, value: route.data?.destination_name ?? "—" },
          ],
          [
            { label: f.seatsRow, value: f.seatsValue(booking.seats) },
            { label: f.waitRow, value: f.waitValue(booking.wait_minutes) },
          ],
        ]}
      />

      <PriceSummary farePerSeat={booking.fare_per_seat} seats={booking.seats} />
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: 48 },
  code: {
    backgroundColor: colors.tint,
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.xs,
  },
  codeLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.4,
    color: colors.primary,
  },
  codeValue: { fontFamily: fontFamily.bold, fontSize: 40, lineHeight: 48, letterSpacing: -1.2, color: colors.primary },
});