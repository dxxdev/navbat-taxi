import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Card, List, Text, useTheme } from "react-native-paper";

import { Screen } from "@/components/Screen";
import { useSession } from "@/core/auth";
import { formatSom } from "@/core/format";
import { supabase } from "@/core/supabase";
import { useCities, useRoutes, useStations } from "@/data/catalog";
import { useProfile } from "@/data/profile";
import { strings } from "@/l10n/strings";
import { queryErrorText, useActiveBooking } from "@/data/passenger";

const s = strings.passenger;
const STORAGE_KEY = "passenger.selection";

type Selection = { cityId: string | null; stationId: string | null };

// Saqlangan tanlov ro'yxatda bo'lsa o'shani, aks holda bittagina bo'lsa o'shani tanlaydi
function pick(list: { id: string }[] | undefined, preferred: string | null | undefined) {
  if (!list || list.length === 0) return null;
  if (preferred && list.some((x) => x.id === preferred)) return preferred;
  return list.length === 1 ? list[0].id : null;
}

export default function PassengerHome() {
  const theme = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useSession();
  const { data: profile } = useProfile();
  const active = useActiveBooking();

  // undefined = AsyncStorage'dan hali o'qilmagan, null = saqlangan tanlov yo'q
  const [saved, setSaved] = useState<Selection | null | undefined>(undefined);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => setSaved(raw ? (JSON.parse(raw) as Selection) : null))
      .catch(() => setSaved(null));
  }, []);

  const cities = useCities();
  const cityId = pick(cities.data, saved?.cityId);
  const stations = useStations(cityId ?? undefined);
  const stationId = pick(stations.data, saved?.stationId);
  const routes = useRoutes(stationId ?? undefined);

  const city = cities.data?.find((c) => c.id === cityId);
  const station = stations.data?.find((x) => x.id === stationId);

  function select(next: Selection) {
    setSaved(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }

  async function onSignOut() {
    await supabase.auth.signOut();
    queryClient.clear(); // keyingi foydalanuvchiga eski kesh ko'rinmasin
  }

  // Faol band bor: faol band ekraniga (14-qism)
  if (session && active.data) return <Redirect href={"/passenger/booking" as Href} />;

  const loading =
    saved === undefined || cities.isLoading || (!!session && active.isLoading);
  const error = cities.error ?? stations.error ?? routes.error;

  return (
    <Screen>
      <View style={styles.topRow}>
        <Text variant="titleMedium" numberOfLines={1} style={styles.flex}>
          {session ? s.welcome(profile?.full_name ?? "") : ""}
        </Text>
        {session ? (
          <Button mode="outlined" onPress={onSignOut}>
            {s.signOut}
          </Button>
        ) : (
          <Button mode="contained" onPress={() => router.push("/login")}>
            {s.signIn}
          </Button>
        )}
      </View>

      <Text variant="headlineMedium">{s.homeTitle}</Text>

      {loading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : error ? (
        <View style={styles.gap}>
          <Text variant="bodyLarge">{queryErrorText(error)}</Text>
          <Button
            mode="contained"
            contentStyle={styles.btn}
            onPress={() => {
              cities.refetch();
              stations.refetch();
              routes.refetch();
            }}
          >
            {strings.common.retry}
          </Button>
        </View>
      ) : cities.data?.length === 0 ? (
        <Text variant="bodyLarge">{s.noRoutes}</Text>
      ) : (
        <>
          {/* Bittadan bo'lsa tanlov ko'rsatilmaydi, faqat qaysi vokzal ekani yoziladi */}
          {city && station ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {`${city.name_uz} · ${station.name}`}
            </Text>
          ) : null}

          {cities.data && cities.data.length > 1 ? (
            <List.Section title={s.city}>
              {cities.data.map((c) => (
                <List.Item
                  key={c.id}
                  title={c.name_uz}
                  style={styles.item}
                  right={(p) => (cityId === c.id ? <List.Icon {...p} icon="check" /> : null)}
                  onPress={() => select({ cityId: c.id, stationId: null })}
                />
              ))}
            </List.Section>
          ) : null}

          {cityId && stations.data && stations.data.length > 1 ? (
            <List.Section title={s.station}>
              {stations.data.map((x) => (
                <List.Item
                  key={x.id}
                  title={x.name}
                  description={x.address}
                  style={styles.item}
                  right={(p) => (stationId === x.id ? <List.Icon {...p} icon="check" /> : null)}
                  onPress={() => select({ cityId, stationId: x.id })}
                />
              ))}
            </List.Section>
          ) : null}

          {stationId ? (
            <View style={styles.gap}>
              <Text variant="titleMedium">{s.route}</Text>
              {routes.isLoading ? (
                <ActivityIndicator />
              ) : routes.data && routes.data.length > 0 ? (
                routes.data.map((r) => (
                  <Card
                    key={r.id}
                    mode="outlined"
                    onPress={() => router.push(`/passenger/queue/${r.id}` as Href)}
                  >
                    <Card.Content style={styles.routeRow}>
                      <View style={styles.flex}>
                        <Text variant="titleMedium">{r.destination_name}</Text>
                        <Text variant="bodyMedium">
                          {`${formatSom(r.fare_min)} – ${formatSom(r.fare_max)}`}
                        </Text>
                      </View>
                      <List.Icon icon="chevron-right" />
                    </Card.Content>
                  </Card>
                ))
              ) : (
                <Text variant="bodyLarge">{s.noRoutes}</Text>
              )}
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  gap: { gap: 12 },
  loader: { marginTop: 24 },
  item: { minHeight: 56 },
  routeRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 56 },
  btn: { height: 52 },
});