import { useQuery } from "@tanstack/react-query";

import { useSession } from "@/core/auth";
import { supabase } from "@/core/supabase";
import { useProfile } from "@/data/profile";
import { queryKeys } from "@/data/queryKeys";
import { unwrap } from "@/data/unwrap";
import { strings } from "@/l10n/strings";
import type { Tables } from "@/types/db";

// ---- get_route_queue natijasi (migratsiya: passenger_rpc) ----

export type QueueStatus = "waiting" | "boarding" | "full";

export type QueueItem = {
  entry_id: string;
  queue_position: number;
  status: QueueStatus; // serverda hisoblanadi
  vehicle: { model: string; color: string; plate_number: string | null };
  // phone faqat kirgan foydalanuvchiga keladi (anon uchun null)
  driver: { name: string | null; phone: string | null; rating: number | null };
  seats: { total: number; seated: number; booked: number; free: number };
  fare: number;
};

export type RouteQueue = {
  route_id: string;
  updated_at: string; // UTC ISO
  items: QueueItem[];
};

// ---- private.booking_json natijasi (book_seat, get_active_booking, cancel_booking) ----

export type PassengerBooking = {
  booking_id: string;
  status: "active" | "seated" | "expired" | "cancelled";
  seats: number;
  fare_per_seat: number;
  total_fare: number;
  wait_minutes: number;
  expires_at: string; // UTC ISO
  seconds_left: number;
  queue_position: number | null; // yozuv 'active' bo'lmasa null
  entry: { entry_id: string; route_id: string; status: string };
  vehicle: { model: string; color: string; plate_number: string | null };
  driver: { name: string | null; phone: string | null };
};

// bookings jadvalidan o'qiladigan yakuniy holat (RLS: faqat o'ziniki)
export type LatestBooking = Pick<
  Tables<"bookings">,
  "id" | "status" | "cancel_reason" | "expires_at" | "closed_at" | "seats"
>;

// ---- RPC funksiyalar ----

// Ommaviy: anon ham chaqira oladi
export async function getRouteQueue(routeId: string): Promise<RouteQueue> {
  const data = await unwrap(supabase.rpc("get_route_queue", { p_route_id: routeId }));
  return data as unknown as RouteQueue;
}

// Faol va muddati o'tmagan band yoki null
export async function getActiveBooking(): Promise<PassengerBooking | null> {
  const data = await unwrap(supabase.rpc("get_active_booking"));
  return data as unknown as PassengerBooking | null;
}

// Quyidagi ikkitasida unwrap ishlatilmaydi: xato kodi (SEATS_UNAVAILABLE va h.k.)
// asl holida kerak (getErrorCode ishlatadi).
export async function bookSeat(input: {
  queueEntryId: string;
  seats: number;
  waitMinutes: number;
  idempotencyKey: string; // expo-crypto randomUUID(); takror so'rovda bir xil
}): Promise<PassengerBooking> {
  const { data, error } = await supabase.rpc("book_seat", {
    p_queue_entry_id: input.queueEntryId,
    p_seats: input.seats,
    p_wait_minutes: input.waitMinutes,
    p_idempotency_key: input.idempotencyKey,
  });
  if (error) throw error;
  return data as unknown as PassengerBooking;
}

export async function cancelBooking(bookingId: string): Promise<PassengerBooking> {
  const { data, error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
  });
  if (error) throw error;
  return data as unknown as PassengerBooking;
}

// Eng so'nggi band (har qanday holatda); umuman band bo'lmasa null
export async function getLatestBooking(): Promise<LatestBooking | null> {
  const rows = await unwrap(
    supabase
      .from("bookings")
      .select("id, status, cancel_reason, expires_at, closed_at, seats")
      .order("created_at", { ascending: false })
      .limit(1),
  );
  return rows[0] ?? null;
}

// ---- Hook'lar ----

export function useRouteQueue(routeId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.passenger.routeQueue(routeId),
    queryFn: () => getRouteQueue(routeId as string),
    enabled: !!routeId,
    refetchInterval: 15_000, // Realtime 16-qismda qo'shiladi
  });
}

// Faqat kirgan yo'lovchi uchun (get_active_booking boshqa rolga FORBIDDEN beradi).
// Faol band bor ekan, har 7 soniyada qayta so'raydi (tugaganini aniqlash uchun).
export function useActiveBooking() {
  const { session } = useSession();
  const { data: profile } = useProfile();
  const userId = session?.user.id;
  return useQuery({
    queryKey: queryKeys.passenger.activeBooking(userId),
    queryFn: getActiveBooking,
    enabled: !!userId && profile?.role === "passenger",
    refetchInterval: (query) => (query.state.data ? 7_000 : false),
  });
}

// Faol band tugagach yakuniy holatni o'qish (faqat enabled = true bo'lganda)
export function useLatestBooking(enabled: boolean) {
  const { session } = useSession();
  const userId = session?.user.id;
  return useQuery({
    queryKey: queryKeys.passenger.latestBooking(userId),
    queryFn: getLatestBooking,
    enabled: enabled && !!userId,
    gcTime: 0, // eski natija keshda qolib, keyingi safar ko'rinmasin
  });
}

// settings: kutish variantlari va maksimal o'rindiq soni
export type BookingSettings = { waitOptions: number[]; maxSeats: number };

export function useBookingSettings() {
  return useQuery({
    queryKey: queryKeys.passenger.bookingSettings,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<BookingSettings> => {
      const rows = await unwrap(
        supabase
          .from("settings")
          .select("key, value")
          .in("key", ["booking.wait_options_min", "booking.max_seats"]),
      );
      const map = new Map(rows.map((r) => [r.key, r.value]));
      const waits = map.get("booking.wait_options_min");
      const max = map.get("booking.max_seats");
      const waitOptions = Array.isArray(waits)
        ? waits.filter((x): x is number => typeof x === "number")
        : [15, 30, 60]; // taxmin: kalit topilmasa
      return {
        waitOptions,
        maxSeats: typeof max === "number" ? max : 4,
      };
    },
  });
}

// unwrap() xatosi allaqachon o'zbekcha matnli Error; ekranda shu yerdan olinadi
export function queryErrorText(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : strings.errors.UNKNOWN;
}