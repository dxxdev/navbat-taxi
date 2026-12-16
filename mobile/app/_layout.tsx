import {
  QueryClient,
  QueryClientProvider,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Redirect,
  Stack,
  useRouter,
  useSegments,
  type Href,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, PaperProvider, Text, useTheme } from "react-native-paper";
import { useFonts } from "expo-font";
import { interFonts } from "@/core/fonts";

import { clearPendingRedirect, getPendingRedirect } from "@/core/redirect";
import { LoadingView } from "@/components/LoadingView";
import { SnackbarProvider } from "@/components/SnackbarProvider";
import { AuthProvider, useSession } from "@/core/auth";
import { getDriverRedirect, getGuardRedirect } from "@/core/guards";
import { theme } from "@/core/theme";
import { useProfile } from "@/data/profile";
import { strings } from "@/l10n/strings";
import { useMyDriver } from "@/data/driver";
import { useRealtimeResume } from "@/core/realtime";
import { NotificationHost } from "@/core/notifications";

// Sessiya va profil tayyor bo'lguncha native splash ko'rinib turadi
SplashScreen.preventAutoHideAsync();

// Ilova/tab oldinga qaytganda kanallarni qayta ulaydi va jonli query'larni yangilaydi
function RealtimeResume() {
  useRealtimeResume();
  return null;
}

// Haydovchi yo'naltirishi: Provider'lar ichida ishlashi uchun alohida komponent.
function DriverGuard() {
  const router = useRouter();
  const segments = useSegments();
  const { data: profile } = useProfile(); // useProfile qaytarishiga qarab moslang
  const isDriver = profile?.role === "driver";
  const { data: driver } = useMyDriver(isDriver);
  const pathname = "/" + segments.join("/");

  useEffect(() => {
    if (!isDriver) return;
    const to = getDriverRedirect(pathname, driver);
    if (to) router.replace(to as Href);
  }, [isDriver, driver, pathname, router]);

  return null;
}

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <PaperProvider theme={theme}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SnackbarProvider>
            <Gate />
          </SnackbarProvider>
          <DriverGuard />
          <RealtimeResume />
        </AuthProvider>
      </QueryClientProvider>
    </PaperProvider>
  );
}

function Gate() {
  const paperTheme = useTheme();
  const queryClient = useQueryClient();
  const segments = useSegments();
  const { session, loading, signOut } = useSession();
  const profileQuery = useProfile();

  const [fontsLoaded, fontError] = useFonts(interFonts);
  // Shrift yuklanmasa ham ilova ochilsin (tizim shrifti bilan)
  const fontsReady = fontsLoaded || !!fontError;

  const profileLoading = !!session && profileQuery.isPending;
  const ready = !loading && !profileLoading && fontsReady;
  const profileFailed = ready && !!session && profileQuery.isError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // Chiqishdan keyin oldingi foydalanuvchi ma'lumotlari keshda qolmasin
  // Kesh faqat haqiqiy chiqishda (sessiya bor edi, endi yo'q) tozalanadi.
  // Kirmagan yo'lovchi ommaviy ekranlarni ko'rganda tozalanmasligi kerak.
  const hadSession = useRef(false);
  useEffect(() => {
    if (loading) return;
    if (session) {
      hadSession.current = true;
    } else if (hadSession.current) {
      hadSession.current = false;
      queryClient.clear();
    }
  }, [loading, session, queryClient]);

  const target = ready
    ? getGuardRedirect({
        segments: segments as string[],
        hasSession: !!session,
        sessionLoading: false, // ready = true bo'lganda sessiya allaqachon yuklangan
        // Profil so'rovi xato bersa, undefined uzatamiz: guard joyida qoldiradi
        profile: profileFailed ? undefined : (profileQuery.data ?? null),
        redirectTo: getPendingRedirect(),
      })
    : null;

  // Qaytish yo'li ishlatildi (foydalanuvchi joyiga yetdi) yoki bekor qilindi (chiqib ketdi)
  useEffect(() => {
    if (!ready) return;
    const inPassenger = segments[0] === "passenger";
    if ((session && !target) || (!session && inPassenger))
      clearPendingRedirect();
  }, [ready, session, target, segments]);

  return (
    <View style={styles.root}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: paperTheme.colors.background },
        }}
      />

      {target ? <Redirect href={target as Href} /> : null}

      {/* Yuklanish qatlami: Stack o'rnatilgan holda qoladi, miltillash bo'lmaydi */}
      {!ready && (
        <View style={StyleSheet.absoluteFill}>
          <LoadingView />
        </View>
      )}

      {profileFailed && (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.center,
            { backgroundColor: paperTheme.colors.background },
          ]}
        >
          <Text variant="titleLarge">{strings.profile.loadFailedTitle}</Text>
          <Text variant="bodyMedium">{strings.profile.loadFailedBody}</Text>
          <Button
            mode="contained"
            contentStyle={styles.btn}
            onPress={() => profileQuery.refetch()}
          >
            {strings.common.retry}
          </Button>
          <Button mode="text" contentStyle={styles.btn} onPress={signOut}>
            {strings.common.signOut}
          </Button>
          <NotificationHost />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  btn: { height: 52 },
});
