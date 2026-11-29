import { useQuery } from "@tanstack/react-query";

import { useSession } from "@/core/auth";
import { supabase } from "@/core/supabase";
import { useProfile } from "@/data/profile";
import { queryKeys } from "@/data/queryKeys";
import { unwrap } from "@/data/unwrap";
import { strings } from "@/l10n/strings";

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

// Quyidagi ikkitasida unwrap ishlatilmaydi: 14-qismda xato kodi
// (SEATS_UNAVAILABLE va h.k.) asl holida kerak bo'ladi.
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

// ---- Hook'lar ----

export function useRouteQueue(routeId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.passenger.routeQueue(routeId),
    queryFn: () => getRouteQueue(routeId as string),
    enabled: !!routeId,
    refetchInterval: 15_000, // Realtime 16-qismda qo'shiladi
  });
}

// Faqat kirgan yo'lovchi uchun (get_active_booking boshqa rolga FORBIDDEN beradi)
export function useActiveBooking() {
  const { session } = useSession();
  const { data: profile } = useProfile();
  const userId = session?.user.id;
  return useQuery({
    queryKey: queryKeys.passenger.activeBooking(userId),
    queryFn: getActiveBooking,
    enabled: !!userId && profile?.role === "passenger",
  });
}

// unwrap() xatosi allaqachon o'zbekcha matnli Error; ekranda shu yerdan olinadi
export function queryErrorText(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : strings.errors.UNKNOWN;
}