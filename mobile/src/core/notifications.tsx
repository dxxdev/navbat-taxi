import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Surface, Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSession } from "@/core/auth";
import { subscribeUserEvents } from "@/core/realtime";
import { strings } from "@/l10n/strings";
import type { UserEvent } from "@/types/notifications";

const s = strings.notifications;
const SHOW_MS = 5000; // bitta xabar ko'rinish vaqti
const MAX_QUEUE = 10; // navbat cheklovi (xabarlar ko'payib ketmasin)

type Item = { id: string; text: string };

// Hodisani o'zbekcha matnga o'giradi; kerak bo'lmasa null
export function notificationText(ev: UserEvent): string | null {
  switch (ev.type) {
    case "booking.new":
      return s.bookingNew(ev.payload.passenger_name ?? s.passengerFallback, ev.payload.seats);
    case "booking.cancelled": {
      const p = ev.payload;
      // 'reason' bor -> yo'lovchiga (haydovchi chiqib ketgan); yo'q -> haydovchiga
      if ("reason" in p) {
        return p.reason === "driver_left" || p.reason === "driver_departed"
          ? s.bookingCancelledDriverGone
          : s.bookingCancelledOther;
      }
      return s.bookingCancelledByPassenger;
    }
    case "booking.expired":
      return s.bookingExpired;
    case "booking.expired_driver":
      return s.bookingExpiredDriver(ev.payload.seats);
    case "booking.seated":
      return s.bookingSeated;
    default:
      return null;
  }
}

// Ildiz layout'da bir marta: xabarlarni ekran tepasida bittadan ko'rsatadi
export function NotificationHost() {
  const { session } = useSession();
  const userId = session?.user.id;
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [queue, setQueue] = useState<Item[]>([]);

  useEffect(() => {
    if (!userId) return;
    const seen = new Set<string>(); // qayta ulanishda takror ko'rsatmaslik uchun
    const unsubscribe = subscribeUserEvents(userId, (ev) => {
      if (seen.has(ev.notification_id)) return;
      seen.add(ev.notification_id);
      const text = notificationText(ev);
      if (text) setQueue((q) => [...q, { id: ev.notification_id, text }].slice(-MAX_QUEUE));
    });
    return () => {
      unsubscribe();
      setQueue([]);
    };
  }, [userId]);

  const current = queue[0];
  const currentId = current?.id;

  useEffect(() => {
    if (!currentId) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), SHOW_MS);
    return () => clearTimeout(t);
  }, [currentId]);

  if (!current) return null;

  return (
    <View style={[styles.wrap, { top: insets.top + 8 }]}>
      <Pressable
        style={styles.pressable}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityHint={s.close}
        onPress={() => setQueue((q) => q.slice(1))}
      >
        <Surface elevation={4} style={[styles.card, { backgroundColor: theme.colors.inverseSurface }]}>
          <Text variant="bodyLarge" style={{ color: theme.colors.inverseOnSurface }}>
            {current.text}
          </Text>
        </Surface>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // Faqat kartaning o'zi bosiladi, qolgan joy ostidagi ekranga o'tkazadi
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: 16,
    zIndex: 1000,
    pointerEvents: "box-none",
  },
  pressable: { width: "100%", maxWidth: 600 },
  card: { borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, minHeight: 52, justifyContent: "center" },
});