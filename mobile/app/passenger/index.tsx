import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppBar } from "@/components/AppBar";
import { LoadingView } from "@/components/LoadingView";
import { CheckMark, ClockIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { InfoCard } from "@/components/ui/InfoCard";
import { Select } from "@/components/ui/Select";
import { useSession } from "@/core/auth";
import { supabase } from "@/core/supabase";
import { colors, fontFamily, spacing, type } from "@/core/tokens";
import { useCities, useRoutes, useStations } from "@/data/catalog";
import { queryErrorText, useActiveBooking } from "@/data/passenger";
import { RouteSteps, type StepStatus } from "@/features/passenger/RouteSteps";
import { strings } from "@/l10n/strings";

const s = strings.picker;
const STORAGE_KEY = "passenger.selection";

type Field = "city" | "station" | "route";
type Selection = {
  cityId: string | null;
  stationId: string | null;
  routeId: string | null;
};
const EMPTY: Selection = { cityId: null, stationId: null, routeId: null };

// Saqlangan qiymat ro'yxatda hali ham bo'lsagina yaroqli hisoblanadi
function valid(
  list: { id: string }[] | undefined,
  id: string | null,
): string | null {
  return id && list?.some((x) => x.id === id) ? id : null;
}

export default function PassengerHome() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useSession();
  const active = useActiveBooking();

  const [sel, setSel] = useState<Selection>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  // undefined = avtomatik (keyingi to'ldirilmagan maydon ochiq), null = hammasi yopiq
  const [manual, setManual] = useState<Field | null | undefined>(undefined);

  // Oxirgi tanlovni xotiradan o'qish
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw)
          setSel({ ...EMPTY, ...(JSON.parse(raw) as Partial<Selection>) });
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  const cities = useCities();
  const cityId = valid(cities.data, sel.cityId);
  const stations = useStations(cityId ?? undefined);
  const stationId = cityId ? valid(stations.data, sel.stationId) : null;
  const routes = useRoutes(stationId ?? undefined);
  const routeId = stationId ? valid(routes.data, sel.routeId) : null;

  const city = cities.data?.find((c) => c.id === cityId);
  const complete = !!cityId && !!stationId && !!routeId;

  const nextField: Field | null = !cityId
    ? "city"
    : !stationId
      ? "station"
      : !routeId
        ? "route"
        : null;
  const openField = manual === undefined ? nextField : manual;

  function update(next: Selection) {
    setSel(next);
    setManual(undefined);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }

  const toggleOf = (f: Field) => (next: boolean) => setManual(next ? f : null);

  async function onSignOut() {
    await supabase.auth.signOut();
    queryClient.clear(); // keyingi foydalanuvchiga eski kesh ko'rinmasin
  }

  function retry() {
    void cities.refetch();
    void stations.refetch();
    void routes.refetch();
  }

  // Faol band bor: faol band ekraniga
  if (session && active.data)
    return <Redirect href={"/passenger/booking" as Href} />;
  if (session && active.isLoading) return <LoadingView />;

  const cityError = cities.error ? queryErrorText(cities.error) : undefined;
  const stationError =
    cityId && stations.error ? queryErrorText(stations.error) : undefined;
  const routeError =
    stationId && routes.error ? queryErrorText(routes.error) : undefined;
  const hasError = !!(cityError || stationError || routeError);

  const statusOf = (f: Field, selected: boolean): StepStatus =>
    selected ? "done" : f === nextField ? "active" : "idle";

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.column}>
        <View style={styles.appBar}>
          <AppBar
            title={strings.app.name}
            onBack={router.canGoBack() ? () => router.back() : undefined}
            right={
              <Pressable
                onPress={session ? onSignOut : () => router.push("/login")}
                accessibilityRole="button"
                hitSlop={8}
                style={styles.authLink}
              >
                <Text style={styles.authLinkText}>
                  {session
                    ? strings.passenger.signOut
                    : strings.passenger.signIn}
                </Text>
              </Pressable>
            }
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.intro}>
            <Text style={styles.kicker}>{s.appLabel}</Text>
            <Text style={styles.heading}>{s.title}</Text>
            <Text style={styles.subtitle}>{s.subtitle}</Text>
          </View>

          <RouteSteps
            steps={[
              { label: s.city, status: statusOf("city", !!cityId) },
              { label: s.station, status: statusOf("station", !!stationId) },
              { label: s.route, status: statusOf("route", !!routeId) },
            ]}
          />

          <View style={styles.form}>
            <Select
              label={s.city}
              placeholder={s.cityPlaceholder}
              loadingText={s.citiesLoading}
              loading={!hydrated || cities.isLoading}
              errorMessage={cityError}
              options={(cities.data ?? []).map((c) => ({
                value: c.id,
                label: c.name_uz,
              }))}
              value={cityId}
              onChange={(id) =>
                update({ cityId: id, stationId: null, routeId: null })
              }
              open={openField === "city"}
              onOpenChange={toggleOf("city")}
            />

            <Select
              label={s.station}
              placeholder={s.stationPlaceholder}
              loadingText={s.stationsLoading}
              disabled={!cityId}
              loading={!!cityId && stations.isLoading}
              errorMessage={stationError}
              options={(stations.data ?? []).map((x) => ({
                value: x.id,
                label: x.name,
              }))}
              value={stationId}
              onChange={(id) =>
                update({ cityId, stationId: id, routeId: null })
              }
              open={openField === "station"}
              onOpenChange={toggleOf("station")}
            />

            <Select
              label={s.route}
              placeholder={s.routePlaceholder}
              loadingText={s.routesLoading}
              disabled={!stationId}
              loading={!!stationId && routes.isLoading}
              errorMessage={routeError}
              columns={1}
              options={(routes.data ?? []).map((r) => ({
                value: r.id,
                label: `${city?.name_uz ?? ""} → ${r.destination_name}`,
              }))}
              value={routeId}
              onChange={(id) => update({ cityId, stationId, routeId: id })}
              open={openField === "route"}
              onOpenChange={toggleOf("route")}
            />
          </View>

          {hasError ? (
            <Button variant="outlined" size="large" fullWidth onPress={retry}>
              {strings.common.retry}
            </Button>
          ) : null}

          {complete ? (
            <InfoCard
              icon={<CheckMark color={colors.primary} />}
              title={s.savedTitle}
              description={s.savedText}
            />
          ) : (
            <InfoCard
              icon={<ClockIcon color={colors.primary} />}
              title={s.hintTitle}
              description={s.hintText}
            />
          )}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            variant="primary"
            size="large"
            fullWidth
            disabled={!complete}
            onPress={() => {
              if (routeId) router.push(`/passenger/queue/${routeId}` as Href);
            }}
          >
            {s.submit}
          </Button>
          <Text style={styles.footerHint}>
            {complete ? s.submitHintReady : s.submitHintIncomplete}
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  // Web'da kontent kengligi 600 px bilan cheklanadi va markazlanadi
  column: {
    flex: 1,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    backgroundColor: colors.canvas,
  },
  appBar: { paddingHorizontal: spacing.md, backgroundColor: colors.surface },
  authLink: { minHeight: 44, justifyContent: "center" },
  authLinkText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.primary,
  },

  scroll: {
    padding: spacing.md,
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  intro: { gap: spacing.sm },
  kicker: {
    fontFamily: fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.4,
    color: colors.primary,
  },
  heading: { ...type.title, color: colors.ink },
  subtitle: { ...type.body, color: colors.muted },
  form: { gap: spacing.lg },

  footer: {
    padding: spacing.md,
    gap: spacing.sm + 4,
    backgroundColor: colors.surface,
  },
  footerHint: {
    textAlign: "center",
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
});
