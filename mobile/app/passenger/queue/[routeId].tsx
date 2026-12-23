import { Href, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Snackbar } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppBar } from "@/components/AppBar";
import { ListIcon, WarningOutline } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { useSession } from "@/core/auth";
import { formatUpdatedAt } from "@/core/dateTime";
import { toTelUrl } from "@/core/phone";
import { useRouteQueueRealtime } from "@/core/realtime";
import { colors, fontFamily, spacing } from "@/core/tokens";
import { useRouteInfo } from "@/data/catalog";
import {
  queryErrorText,
  useRouteQueue,
  type QueueItem,
} from "@/data/passenger";
import { useQueueCache } from "@/data/queueCache";
import { QueueCard } from "@/features/passenger/QueueCard";
import { QueueHero } from "@/features/passenger/QueueHero";
import {
  QueueLoadingCard,
  QueueSkeleton,
  QueueStateCard,
  StaleNotice,
} from "@/features/passenger/QueueStates";
import { strings } from "@/l10n/strings";

const q = strings.queue;
const NOTE_MS = 3000; // "ko'rish joyingiz saqlandi" xabari ko'rinish vaqti

type Range = { first: number; last: number };

// Modul darajasidagi doimiy: har renderda yangi obyekt yaratilmaydi (FlatList buni o'zgartirishga ruxsat bermaydi)
type ViewableInfo = { viewableItems: { item: unknown }[] };
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 10 };

export default function RouteQueueScreen() {
  const router = useRouter();
  const { session } = useSession();
  const { routeId } = useLocalSearchParams<{ routeId: string }>();

  const route = useRouteInfo(routeId);
  const queue = useRouteQueue(routeId);
  useRouteQueueRealtime(routeId); // signal kelganda ro'yxat o'zi yangilanadi
  const cached = useQueueCache(routeId, queue.data);
  const { refetch } = queue;

  const [refreshing, setRefreshing] = useState(false);
  const [note, setNote] = useState(false);
  const [range, setRange] = useState<Range | null>(null);
  const [snack, setSnack] = useState<string | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (noteTimer.current) clearTimeout(noteTimer.current);
    },
    [],
  );

  // ---- Qaysi ma'lumot ko'rsatiladi ----
  // So'nggi so'rov xato bersa: avval react-query'dagi eski ma'lumot, bo'lmasa saqlangan nusxa
  const data = queue.data ?? (queue.isError ? cached : null);
  const stale = queue.isError && !!data;
  const failedNoData = queue.isError && !data;
  const loading = !data && !queue.isError;
  const items = data?.items ?? [];
  const total = items.length;
  const empty = !!data && !stale && total === 0;

  // ---- Ekrandagi ko'rinadigan oraliq (sarlavha va pastki panel uchun) ----
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: ViewableInfo) => {
      const pos = viewableItems.map(
        (v) => (v.item as QueueItem).queue_position,
      );
      setRange(
        pos.length ? { first: Math.min(...pos), last: Math.max(...pos) } : null,
      );
    },
    [],
  );

  const flashNote = useCallback(() => {
    setNote(true);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(false), NOTE_MS);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Ro'yxat qayta chizilganda FlatList scroll joyini saqlaydi (keyExtractor = entry_id)
      const result = await refetch();
      if (result.status === "success") flashNote();
    } finally {
      setRefreshing(false);
    }
  }, [refetch, flashNote]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/passenger");
  };

  const onBook = (entryId: string) => {
    if (!session) {
      // Kirmagan yo'lovchiga avval mashina va "kiring" ekrani ko'rsatiladi
      router.push(`/passenger/car/${entryId}/gate?routeId=${routeId}` as Href);
      return;
    }
    router.push(`/passenger/book/${entryId}?routeId=${routeId}` as Href);
  };

  const onOpen = (entryId: string) =>
    router.push(`/passenger/car/${entryId}?routeId=${routeId}` as Href);

  const onCall = async (phone: string) => {
    try {
      // Web'da canOpenURL ishonchsiz, shuning uchun to'g'ridan-to'g'ri ochamiz
      await Linking.openURL(toTelUrl(phone));
    } catch {
      setSnack(`${strings.passenger.callFailed} ${phone}`);
    }
  };

  // ---- Sarlavha matnlari ----
  const hero = useMemo(() => {
    const st = route.data?.stations;
    const meta = data
      ? q.updatedAt(formatUpdatedAt(data.updated_at))
      : failedNoData
        ? q.fetchFailed
        : q.neverUpdated;
    return {
      station: st?.name ?? "",
      origin: st?.cities?.name_uz,
      destination: route.data?.destination_name ?? "",
      meta,
    };
  }, [route.data, data, failedNoData]);

  let subtitle: string;
  if (loading) subtitle = q.loadingSubtitle;
  else if (failedNoData) subtitle = q.errorSubtitle;
  else if (total === 0) subtitle = q.countTotal(0);
  else if (range && (range.first > 1 || range.last < total)) {
    subtitle = q.countRange(range.first, Math.min(range.last, total), total);
  } else subtitle = q.countInOrder(total);

  // ---- Pastki panel matni (ro'yxat holatida) ----
  let footerText: { text: string; accent: boolean } | null = null;
  if (data && total > 0) {
    if (stale) footerText = { text: q.staleFooter, accent: false };
    else if (note) footerText = { text: q.refreshedKeepPlace, accent: true };
    else if (range && range.first > 1) {
      footerText = {
        text:
          range.last >= total
            ? q.listEnd(total)
            : q.viewing(String(range.first).padStart(2, "0")),
        accent: false,
      };
    }
  }

  const showHeaderButton = !loading && !failedNoData && !empty;

  // ---- Tana ----
  let body: React.ReactNode;
  if (loading) {
    body = (
      <ScrollView contentContainerStyle={styles.pad}>
        <QueueLoadingCard text={q.loadingList} />
        <QueueSkeleton count={2} />
      </ScrollView>
    );
  } else if (failedNoData) {
    const offline =
      queue.error instanceof Error &&
      queue.error.message === strings.errors.NETWORK;
    body = (
      <ScrollView contentContainerStyle={styles.pad}>
        <QueueStateCard
          tone="error"
          icon={<WarningOutline width={22} height={20} color={colors.error} />}
          title={offline ? q.offlineTitle : q.errorTitle}
          text={offline ? q.offlineText : queryErrorText(queue.error)}
        />
      </ScrollView>
    );
  } else if (empty) {
    body = (
      <ScrollView contentContainerStyle={styles.pad}>
        <QueueStateCard
          tone="neutral"
          icon={<ListIcon width={22} height={18} color={colors.primary} />}
          title={q.emptyTitle}
          text={q.emptyText}
          actionLabel={q.otherRoute}
          onAction={() => router.replace("/passenger")}
        />
      </ScrollView>
    );
  } else {
    body = (
      <FlatList
        data={items}
        keyExtractor={(i) => i.entry_id}
        renderItem={({ item }) => (
          <QueueCard
            item={item}
            stale={stale}
            onBook={onBook}
            onCall={onCall}
            onOpen={onOpen}
          />
        )}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={styles.pad}
        viewabilityConfig={VIEWABILITY_CONFIG}
        onViewableItemsChanged={onViewableItemsChanged}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Web'da kontent kengligi 600 px bilan cheklanadi va markazlanadi */}
      <View style={styles.column}>
        <View style={styles.appBar}>
          <AppBar title={q.screenTitle} onBack={goBack} />
        </View>

        <View style={styles.top}>
          <QueueHero {...hero} />
          {stale ? (
            <StaleNotice title={q.staleTitle} text={q.staleText} />
          ) : null}
          <View style={styles.sectionRow}>
            <View style={styles.sectionText}>
              <Text style={styles.sectionTitle}>{q.listTitle}</Text>
              <Text style={styles.sectionSubtitle}>{subtitle}</Text>
            </View>
            {showHeaderButton ? (
              <Button
                variant="outlined"
                size="large"
                loading={refreshing}
                onPress={onRefresh}
              >
                {stale ? q.retry : q.refresh}
              </Button>
            ) : null}
          </View>
        </View>

        <View style={styles.flex}>{body}</View>

        {failedNoData || empty ? (
          <View style={styles.footerAction}>
            <Button
              variant="primary"
              size="large"
              fullWidth
              loading={refreshing}
              onPress={onRefresh}
            >
              {failedNoData ? q.retry : q.refreshQueue}
            </Button>
          </View>
        ) : footerText ? (
          <View style={styles.footerInfo} accessibilityLiveRegion="polite">
            <Text
              style={[
                styles.footerText,
                footerText.accent && { color: colors.primary },
              ]}
            >
              {footerText.text}
            </Text>
          </View>
        ) : null}
      </View>

      <Snackbar
        visible={snack !== null}
        onDismiss={() => setSnack(null)}
        duration={4000}
      >
        {snack ?? ""}
      </Snackbar>
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={{ height: spacing.md }} />;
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
  top: { padding: spacing.md, gap: spacing.md },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  sectionText: { flex: 1 },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.4,
    color: colors.ink,
  },
  sectionSubtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.muted,
  },
  pad: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  footerInfo: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  footerText: {
    fontFamily: fontFamily.medium,
    fontSize: 16,
    lineHeight: 24,
    color: colors.muted,
    textAlign: "center",
  },
  footerAction: { padding: spacing.md, backgroundColor: colors.surface },
});
