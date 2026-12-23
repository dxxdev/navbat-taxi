import {
  Redirect,
  useLocalSearchParams,
  useRouter,
  type Href,
} from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { FlowScreen, ButtonRow } from "@/components/FlowScreen";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";
import { SummaryCard } from "@/components/ui/SummaryCard";
import { useSession } from "@/core/auth";
import { formatSom } from "@/core/format";
import { colors, fontFamily, radius, spacing } from "@/core/tokens";
import { useDial } from "@/core/useDial";
import { useRouteInfo } from "@/data/catalog";
import { queryErrorText } from "@/data/passenger";
import { useQueueEntry } from "@/data/queueEntry";
import { EntryState, missingStatus } from "@/features/passenger/EntryState";
import { VehicleHero } from "@/features/passenger/VehicleHero";
import { strings } from "@/l10n/strings";
import { UserIcon } from "@/components/icons";

const f = strings.flow;

// Mashina tafsiloti: kirmasdan ham ko'riladi
export default function CarDetailScreen() {
  const router = useRouter();
  const { session } = useSession();
  const dial = useDial();
  const { entryId, routeId } = useLocalSearchParams<{
    entryId: string;
    routeId?: string;
  }>();
  const route = useRouteInfo(routeId);
  const { queue, item } = useQueueEntry(routeId, entryId);

  if (!routeId) return <Redirect href="/passenger" />;

  const toQueue = () => router.replace(`/passenger/queue/${routeId}` as Href);
  const goBack = () => (router.canGoBack() ? router.back() : toQueue());
  const onBook = () => {
    const base = session ? "book" : "car";
    const suffix = session ? "" : "/gate";
    router.push(
      `/passenger/${base}/${entryId}${suffix}?routeId=${routeId}` as Href,
    );
  };

  if (!item) {
    return (
      <FlowScreen title={f.carTitle} onBack={goBack}>
        <EntryState
          status={missingStatus(queue)}
          errorText={queryErrorText(queue.error)}
          onRetry={() => void queue.refetch()}
          onToQueue={toQueue}
        />
      </FlowScreen>
    );
  }

  const noSeats = item.seats.free <= 0;
  const phone = item.driver.phone;

  return (
    <FlowScreen
      title={f.carTitle}
      onBack={goBack}
      footer={
        <ButtonRow>
          {phone ? (
            <Button
              variant="outlined"
              size="large"
              fullWidth
              onPress={() => void dial(phone)}
            >
              {f.call}
            </Button>
          ) : null}
          <Button
            variant="primary"
            size="large"
            fullWidth
            disabled={noSeats}
            onPress={onBook}
          >
            {noSeats ? f.noSeats : f.book}
          </Button>
        </ButtonRow>
      }
    >
      <VehicleHero
        size="large"
        origin={route.data?.stations?.cities?.name_uz}
        destination={route.data?.destination_name ?? ""}
        position={item.queue_position}
        model={item.vehicle.model}
        plate={item.vehicle.plate_number}
        color={item.vehicle.color}
        status={item.status}
      />

      <SectionCard title={f.driver}>
        <View style={styles.driverRow}>
          <View style={styles.avatar}>
            <UserIcon size={20} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.name}>{item.driver.name ?? "—"}</Text>
            <Text style={styles.role}>{f.driver}</Text>
          </View>
        </View>
      </SectionCard>

      <SummaryCard
        title={f.tripInfo}
        groups={[
          [
            {
              label: f.seatsFreeTotal,
              value: `${item.seats.free} / ${item.seats.total}`,
            },
            { label: f.queuePlace, value: f.place(item.queue_position) },
            { label: f.farePerSeatShort, value: formatSom(item.fare) },
          ],
        ]}
        footer={f.cashToDriver}
      />
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  driverRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    fontFamily: fontFamily.semiBold,
    fontSize: 18,
    lineHeight: 26,
    color: colors.ink,
  },
  role: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.muted,
  },
});
