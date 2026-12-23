import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { Redirect, useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { FlowScreen } from "@/components/FlowScreen";
import { Banner } from "@/components/ui/Banner";
import { Button } from "@/components/ui/Button";
import { PriceSummary } from "@/components/ui/PriceSummary";
import { ScreenIntro } from "@/components/ui/ScreenIntro";
import { SectionCard } from "@/components/ui/SectionCard";
import { SummaryCard } from "@/components/ui/SummaryCard";
import { useSession } from "@/core/auth";
import { getErrorCode, getErrorMessage } from "@/core/errors";
import { colors, fontFamily, spacing } from "@/core/tokens";
import { useLatest } from "@/core/useLatest";
import { useRouteInfo } from "@/data/catalog";
import { bookSeat, queryErrorText } from "@/data/passenger";
import { queryKeys } from "@/data/queryKeys";
import { useQueueEntry } from "@/data/queueEntry";
import { EntryState, missingStatus } from "@/features/passenger/EntryState";
import { VehicleHero } from "@/features/passenger/VehicleHero";
import { strings } from "@/l10n/strings";

const f = strings.flow;

type Problem =
  | { kind: "seats"; free: number }
  | { kind: "gone" }
  | { kind: "error"; message: string };

// book_seat xatosining detail qismidan "free=N" ni oladi (requested=%s free=%s)
function parseFree(e: unknown): number | null {
  const details = (e as { details?: unknown } | null)?.details;
  const m = typeof details === "string" ? /free=(\d+)/.exec(details) : null;
  return m ? Number(m[1]) : null;
}

export default function ConfirmScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const { session } = useSession();
  const userId = session?.user.id;
  const {
    entryId,
    routeId,
    seats: seatsParam,
    wait: waitParam,
  } = useLocalSearchParams<{ entryId: string; routeId?: string; seats?: string; wait?: string }>();

  const route = useRouteInfo(routeId);
  const { queue, item } = useQueueEntry(routeId, entryId);
  const shown = useLatest(item); // mashina yo'qolsa ham ekran saqlanadi

  // Kalit ekran ochilganda BIR MARTA yaratiladi: "Qayta urinish" takror band yaratmaydi
  const [idempotencyKey] = useState(() => randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const seats = Number(seatsParam);
  const wait = Number(waitParam);
  const validParams =
    !!routeId && Number.isInteger(seats) && seats >= 1 && Number.isInteger(wait) && wait > 0;

  if (!routeId) return <Redirect href="/passenger" />;
  if (!validParams) return <Redirect href={`/passenger/book/${entryId}?routeId=${routeId}` as Href} />;

  const form = `/passenger/book/${entryId}?routeId=${routeId}`;
  const toQueue = () => router.replace(`/passenger/queue/${routeId}` as Href);
  const goEdit = () => (router.canGoBack() ? router.back() : router.replace(form as Href));

  async function submit() {
    if (!shown || submitting) return;
    setSubmitting(true);
    setProblem(null);
    try {
      const booking = await bookSeat({
        queueEntryId: shown.entry_id,
        seats,
        waitMinutes: wait,
        idempotencyKey,
      });
      qc.setQueryData(queryKeys.passenger.activeBooking(userId), booking);
      router.replace("/passenger/booking");
    } catch (e) {
      setSubmitting(false);
      const code = getErrorCode(e);
      if (code === "ALREADY_HAS_ACTIVE_BOOKING") {
        qc.removeQueries({ queryKey: queryKeys.passenger.activeBooking(userId) });
        router.replace("/passenger/booking");
      } else if (code === "SEATS_UNAVAILABLE") {
        setProblem({ kind: "seats", free: parseFree(e) ?? shown.seats.free });
        void queue.refetch();
      } else if (code === "ENTRY_NOT_BOOKABLE") {
        setProblem({ kind: "gone" });
      } else {
        const base = code === "UNKNOWN" ? f.serverUnconfirmed : getErrorMessage(e);
        setProblem({ kind: "error", message: base });
      }
    }
  }

  if (!shown) {
    return (
      <FlowScreen title={f.confirmTitle} onBack={goEdit}>
        <EntryState
          status={missingStatus(queue)}
          errorText={queryErrorText(queue.error)}
          onRetry={() => void queue.refetch()}
          onToQueue={toQueue}
        />
      </FlowScreen>
    );
  }

  // ---- Yuqori qism: oddiy holatda kirish matni, muammoda banner ----
  let top: ReactNode;
  if (problem?.kind === "seats") {
    top = <Banner tone="warning" title={f.notEnoughTitle} text={f.notEnoughText(seats, problem.free)} />;
  } else if (problem?.kind === "error") {
    top = <Banner tone="error" title={f.failedTitle} text={`${problem.message} ${f.selectionSaved}`} />;
  } else if (problem?.kind === "gone") {
    top = <Banner tone="warning" title={f.goneTitle} text={f.goneText} />;
  } else {
    top = <ScreenIntro kicker={f.confirmKicker} title={f.confirmHeading} description={f.confirmText} />;
  }

  // ---- Pastki panel ----
  let footer: ReactNode;
  if (problem?.kind === "gone") {
    footer = (
      <Button variant="primary" size="large" fullWidth onPress={toQueue}>
        {f.toQueue}
      </Button>
    );
  } else if (problem?.kind === "seats") {
    footer =
      problem.free > 0 ? (
        <>
          <Button variant="primary" size="large" fullWidth onPress={goEdit}>
            {f.changeSeats}
          </Button>
          <Button variant="text" size="large" fullWidth onPress={toQueue}>
            {f.otherCar}
          </Button>
        </>
      ) : (
        <Button variant="primary" size="large" fullWidth onPress={toQueue}>
          {f.otherCar}
        </Button>
      );
  } else {
    footer = (
      <>
        <Button
          variant="primary"
          size="large"
          fullWidth
          loading={submitting}
          disabled={submitting}
          onPress={() => void submit()}
        >
          {problem?.kind === "error" ? strings.common.retry : f.confirm}
        </Button>
        <Button variant="text" size="large" fullWidth disabled={submitting} onPress={goEdit}>
          {f.editSelection}
        </Button>
      </>
    );
  }

  return (
    <FlowScreen title={f.confirmTitle} onBack={goEdit} footer={footer}>
      {top}

      <VehicleHero
        origin={route.data?.stations?.cities?.name_uz}
        destination={route.data?.destination_name ?? ""}
        position={shown.queue_position}
        model={shown.vehicle.model}
        plate={shown.vehicle.plate_number}
        color={shown.vehicle.color}
      />

      <SummaryCard
        groups={[
          [
            { label: f.boardingPlace, value: route.data?.stations?.name ?? "—" },
            { label: f.routeRow, value: route.data?.destination_name ?? "—" },
          ],
          [
            { label: f.seatsRow, value: f.seatsValue(seats) },
            { label: f.waitRow, value: f.waitValue(wait) },
          ],
        ]}
      />

      {problem?.kind === "seats" ? (
        <SectionCard>
          <View style={styles.freeRow}>
            <Text style={styles.freeLabel}>{f.nowFreeTotal}</Text>
            <Text style={styles.freeValue}>{`${problem.free} / ${shown.seats.total}`}</Text>
          </View>
          <Text style={styles.freeHint}>
            {problem.free > 0 ? f.chooseFewer(problem.free) : f.chooseOther}
          </Text>
        </SectionCard>
      ) : (
        <PriceSummary farePerSeat={shown.fare} seats={seats} />
      )}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  freeRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  freeLabel: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
  freeValue: { fontFamily: fontFamily.bold, fontSize: 18, lineHeight: 26, color: colors.ink },
  freeHint: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, color: colors.muted },
});