import { Href, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  FlatList,
  Linking,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import {
  ActivityIndicator,
  Button,
  IconButton,
  Snackbar,
  Text,
} from "react-native-paper";

import { ScreenContainer } from "@/components/ScreenContainer";
import { useSession } from "@/core/auth";
import { useRouteInfo } from "@/data/catalog";
import { queryErrorText, useRouteQueue } from "@/data/passenger";
import { strings } from "@/l10n/strings";
import { QueueCard } from "@/features/passenger/QueueCard";
import { LiveDot } from "@/components/LiveDot";
import { useRouteQueueRealtime } from "@/core/realtime";
import { toTelUrl } from "@/core/phone";

const s = strings.passenger;

export default function RouteQueueScreen() {
  const router = useRouter();
  const { session } = useSession();
  const { routeId } = useLocalSearchParams<{ routeId: string }>();

  const route = useRouteInfo(routeId);
  const queue = useRouteQueue(routeId);
  const live = useRouteQueueRealtime(routeId);

  const [snack, setSnack] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // "Yangilandi: X soniya oldin": har soniyada qayta hisoblanadi
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const secondsAgo = queue.dataUpdatedAt
    ? Math.max(0, Math.floor((now - queue.dataUpdatedAt) / 1000))
    : 0;

  // Pull-to-refresh: avtomatik so'rov (15 s) belgini miltillatmasligi uchun alohida holat
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await queue.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/passenger");
  };

  const onBook = (entryId: string) => {
    const target = `/passenger/book/${entryId}?routeId=${routeId}`;
    if (!session) {
      // Kirgach shu band qilish ekraniga qaytariladi (guards.ts + core/redirect.ts)
      router.push({ pathname: "/login", params: { redirectTo: target } });
      return;
    }
    router.push(target as Href);
  };

  const onCall = async (phone: string) => {
    try {
      // Web'da canOpenURL ishonchsiz, shuning uchun to'g'ridan-to'g'ri ochamiz
       await Linking.openURL(toTelUrl(phone));
    } catch {
      setSnack(`${s.callFailed} ${phone}`);
    }
  };

  const station = route.data?.stations;
  const title = route.data
    ? `${station?.name ?? ""} → ${route.data.destination_name}`
    : " ";

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <IconButton
          icon="arrow-left"
          accessibilityLabel={s.back}
          onPress={goBack}
        />
        <Text variant="titleLarge" style={styles.flex}>
          {title}
        </Text>
      </View>
      {queue.data ? (
        <View style={styles.updatedRow}>
          <Text variant="bodyMedium">{s.queueUpdated(secondsAgo)}</Text>
          <LiveDot connected={live.connected} />
        </View>
      ) : null}
    </View>
  );

  let body;
  if (queue.isLoading) {
    body = <ActivityIndicator size="large" style={styles.loader} />;
  } else if (queue.isError && !queue.data) {
    body = (
      <View style={styles.center}>
        <Text variant="bodyLarge">{queryErrorText(queue.error)}</Text>
        <Button
          mode="contained"
          contentStyle={styles.btn}
          onPress={() => void queue.refetch()}
        >
          {strings.common.retry}
        </Button>
      </View>
    );
  } else {
    body = (
      <FlatList
        data={queue.data?.items ?? []}
        keyExtractor={(i) => i.entry_id}
        renderItem={({ item }) => (
          <QueueCard item={item} onBook={onBook} onCall={onCall} />
        )}
        ListEmptyComponent={
          <Text variant="bodyLarge" style={styles.empty}>
            {s.queueEmpty}
          </Text>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    );
  }

  return (
    <ScreenContainer>
      {header}
      <View style={styles.flex}>{body}</View>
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
  header: { gap: 4, marginBottom: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  updatedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginLeft: 12,
  },
  loader: { marginTop: 48 },
  center: { gap: 16, paddingVertical: 32 },
  empty: { textAlign: "center", marginTop: 32 },
  btn: { height: 52 },
});
