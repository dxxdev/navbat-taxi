// Bildirishnoma turlari va payload'lari: yagona manba.
// SQL tomoni: migratsiya `notify_outbox` dagi izoh. Hodisa 16-qismdagi `user:<id>` kanalidan
// { notification_id, type, payload } ko'rinishida keladi.

export const NOTIFICATION_TYPES = [
  "booking.new",
  "booking.cancelled",
  "booking.expired",
  "booking.expired_driver",
  "booking.seated",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

// Haydovchiga: yo'lovchi o'z bandini bekor qildi (cancel_booking)
export type BookingCancelledToDriverPayload = {
  booking_id: string;
  passenger_name: string | null;
  seats: number;
};

// Yo'lovchiga: haydovchi chiqib ketdi (private.cancel_entry_bookings)
export type BookingCancelledToPassengerPayload = {
  booking_id: string;
  reason: "driver_left" | "driver_departed" | (string & {});
};

export type NotificationPayloads = {
  "booking.new": { booking_id: string; passenger_name: string | null; seats: number };
  "booking.cancelled": BookingCancelledToDriverPayload | BookingCancelledToPassengerPayload;
  "booking.expired": { booking_id: string };
  "booking.expired_driver": { booking_id: string; seats: number };
  "booking.seated": { booking_id: string; queue_entry_id: string; seats: number };
};

// Realtime orqali keladigan hodisa
export type UserEvent = {
  [K in NotificationType]: {
    notification_id: string;
    type: K;
    payload: NotificationPayloads[K];
  };
}[NotificationType];

export function isUserEvent(value: unknown): value is UserEvent {
  if (typeof value !== "object" || value === null) return false;
  const v = value as { notification_id?: unknown; type?: unknown; payload?: unknown };
  return (
    typeof v.notification_id === "string" &&
    typeof v.type === "string" &&
    (NOTIFICATION_TYPES as readonly string[]).includes(v.type) &&
    typeof v.payload === "object" &&
    v.payload !== null
  );
}