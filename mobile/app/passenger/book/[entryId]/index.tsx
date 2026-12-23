import { Redirect, useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { FlowScreen } from "@/components/FlowScreen";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { OptionPillGroup } from "@/components/ui/OptionPill";
import { PriceSummary } from "@/components/ui/PriceSummary";
import { config } from "@/core/config";
import { colors, fontFamily, spacing } from "@/core/tokens";
import { isWaitAllowed, TEST_WAITS, waitHint } from "@/core/waitRules";
import { useRouteInfo } from "@/data/catalog";
import { queryErrorText, useBookingSettings } from "@/data/passenger";
import { useQueueEntry } from "@/data/queueEntry";
import { EntryState, missingStatus } from "@/features/passenger/EntryState";
import { VehicleHero } from "@/features/passenger/VehicleHero";
import { strings } from "@/l10n/strings";

const f = strings.flow;

export default function BookFormScreen() {
  const router = useRouter();
  const { entryId, routeId } = useLocalSearchParams<{ entryId: string; routeId?: string }>();
  const route = useRouteInfo(routeId);
  const { queue, item } = useQueueEntry(routeId, entryId);
  const settings = useBookingSettings();

  const [seatsState, setSeatsState] = useState(1);
  const [waitState, setWaitState] = useState<number | null>(null);

  if (!routeId) return <Redirect href="/passenger" />;

  const toQueue = () => router.replace(`/passenger/queue/${routeId}` as Href);
  const goBack = () => (router.canGoBack() ? router.back() : toQueue());

  let body: ReactNode;
  let footer: ReactNode = null;

  if (!item) {
    body = (
      <EntryState
        status={missingStatus(queue)}
        errorText={queryErrorText(queue.error)}
        onRetry={() => void queue.refetch()}
        onToQueue={toQueue}
      />
    );
  } else if (!settings.data) {
    body = (
      <EntryState
        status={settings.isError ? "error" : "loading"}
        errorText={queryErrorText(settings.error)}
        onRetry={() => void settings.refetch()}
        onToQueue={toQueue}
      />
    );
  } else {
    const free = item.seats.free;
    const position = item.queue_position;

    // O'rindiqlar: 1..max_seats, bo'sh joydan ko'pi o'chiq
    const seats = Math.min(seatsState, Math.max(1, free));
    const seatOptions = Array.from({ length: settings.data.maxSeats }, (_, i) => ({
      value: i + 1,
      label: String(i + 1),
      disabled: i + 1 > free,
    }));

    // Kutish vaqti: server ro'yxati (production'da 1 va 5 yashirin), navbat o'rniga qarab cheklanadi
    const waitOptions = settings.data.waitOptions
      .filter((m) => config.showTestWaits || !TEST_WAITS.includes(m))
      .sort((a, b) => a - b);
    const allowed = waitOptions.filter((m) => isWaitAllowed(m, position));
    const wait =
      waitState !== null && allowed.includes(waitState)
        ? waitState
        : allowed.includes(15)
          ? 15
          : (allowed[0] ?? null);
    const hint = waitHint(position, waitOptions);
    const hasTestWaits = config.showTestWaits && waitOptions.some((m) => TEST_WAITS.includes(m));

    const onContinue = () => {
      if (wait === null) return;
      router.push(
        `/passenger/book/${entryId}/confirm?routeId=${routeId}&seats=${seats}&wait=${wait}` as Href,
      );
    };

    footer = (
      <Button variant="primary" size="large" fullWidth disabled={free <= 0 || wait === null} onPress={onContinue}>
        {f.review}
      </Button>
    );

    body = (
      <>
        {free <= 0 ? (
          <Banner tone="warning" title={strings.passenger.noSeatsTitle} text={strings.passenger.noSeatsText} />
        ) : null}

        <VehicleHero
          origin={route.data?.stations?.cities?.name_uz}
          destination={route.data?.destination_name ?? ""}
          position={position}
          model={item.vehicle.model}
          plate={item.vehicle.plate_number}
          color={item.vehicle.color}
        />

        <View style={styles.section}>
          <View style={styles.head}>
            <Text style={styles.title}>{f.seatsCount}</Text>
            <Text style={styles.meta}>{f.seatsOf(free, item.seats.total)}</Text>
          </View>
          <OptionPillGroup
            options={seatOptions}
            value={seats}
            onChange={setSeatsState}
            accessibilityLabel={f.seatsCount}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.title}>{f.waitTitle}</Text>
          <OptionPillGroup
            options={waitOptions.map((m) => ({
              value: m,
              label: String(m),
              disabled: !isWaitAllowed(m, position),
            }))}
            value={wait}
            onChange={setWaitState}
            accessibilityLabel={f.waitTitle}
          />
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
          {hasTestWaits ? <Text style={styles.hint}>{f.testWaitsHint}</Text> : null}
        </View>

        <PriceSummary farePerSeat={item.fare} seats={seats} note={f.payToDriver} />
      </>
    );
  }

  return (
    <FlowScreen title={f.bookTitle} onBack={goBack} footer={footer}>
      {body}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm + 4 },
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm },
  title: { fontFamily: fontFamily.semiBold, fontSize: 18, lineHeight: 26, color: colors.ink },
  meta: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
  hint: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
});