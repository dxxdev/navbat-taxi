import type { RealtimeChannel } from "@supabase/supabase-js";
import { useQueryClient, type QueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";

import { supabase } from "@/core/supabase";
import { queryKeys } from "@/data/queryKeys";
import { isUserEvent, type UserEvent } from "@/types/notifications";

const SILENCE_MS = 30_000; // shuncha vaqt signal bo'lmasa zaxira polling yoqiladi
const POLL_MS = 15_000; // zaxira polling oralig'i
const COALESCE_MS = 1_000; // signallarni birlashtirish oralig'i
const CLOSE_DELAY_MS = 500; // oxirgi tinglovchi ketgach kanalni yopishni kechiktirish

export type LiveState = {
  /** Kanal SUBSCRIBED (indikator uchun) */
  connected: boolean;
  /** Zaxira polling yoqilgan */
  polling: boolean;
};

// ---------------------------------------------------------------------------
// Kanal reyestri: bitta mavzuga bitta kanal (hisoblagich bilan).
// React Strict Mode (mount -> unmount -> mount) va bir nechta ekranning bitta
// kanalga obuna bo'lishidan himoya qiladi; yopish kechiktiriladi.
// ---------------------------------------------------------------------------

type Listener = (event: string, payload?: unknown) => void;
type StatusListener = (connected: boolean) => void;

type Entry = {
  key: string;
  topic: string;
  isPrivate: boolean;
  channel: RealtimeChannel | null;
  listeners: Set<Listener>;
  statusListeners: Set<StatusListener>;
  connected: boolean;
  closeTimer: ReturnType<typeof setTimeout> | null;
  generation: number; // kechikib kelgan ochilishlarni bekor qilish uchun
};

const entries = new Map<string, Entry>();

function setConnected(entry: Entry, value: boolean) {
  if (entry.connected === value) return;
  entry.connected = value;
  entry.statusListeners.forEach((l) => l(value));
}

async function openChannel(entry: Entry) {
  const gen = ++entry.generation;

  if (entry.isPrivate) {
    // Yopiq kanal uchun JWT Realtime'ga berilgan bo'lishi kerak
    try {
      await supabase.realtime.setAuth();
    } catch {
      // sessiya yo'q bo'lsa kanal baribir CHANNEL_ERROR beradi, zaxira polling ishlaydi
    }
  }
  // Kutish paytida kanal yopilgan yoki qayta ochish so'ralgan bo'lishi mumkin
  if (gen !== entry.generation || entries.get(entry.key) !== entry) return;

  const channel = supabase.channel(entry.topic, {
    config: { private: entry.isPrivate },
  });
  entry.channel = channel;

    channel
    .on("broadcast", { event: "*" }, (msg) => {
      entry.listeners.forEach((l) => l(msg.event, msg.payload));
    })
    .subscribe((status) => {
      if (entry.channel !== channel) return; // eski kanalning kechikkan holati
      setConnected(entry, status === "SUBSCRIBED");
    });
}

function closeChannel(entry: Entry) {
  const channel = entry.channel;
  entry.channel = null;
  entry.generation++;
  if (channel) void supabase.removeChannel(channel);
  setConnected(entry, false);
}

/** Mavzuga obuna bo'ladi; qaytarilgan funksiya obunani bekor qiladi. */
function subscribeTopic(
  topic: string,
  isPrivate: boolean,
  listener: Listener,
  statusListener: StatusListener,
): () => void {
  const key = `${isPrivate ? "private" : "public"}:${topic}`;
  let found = entries.get(key);
  if (!found) {
    found = {
      key,
      topic,
      isPrivate,
      channel: null,
      listeners: new Set(),
      statusListeners: new Set(),
      connected: false,
      closeTimer: null,
      generation: 0,
    };
    entries.set(key, found);
    void openChannel(found);
  }
  const entry = found;

  if (entry.closeTimer) {
    clearTimeout(entry.closeTimer);
    entry.closeTimer = null;
  }
  entry.listeners.add(listener);
  entry.statusListeners.add(statusListener);
  statusListener(entry.connected);

  return () => {
    entry.listeners.delete(listener);
    entry.statusListeners.delete(statusListener);
    if (entry.listeners.size === 0 && !entry.closeTimer) {
      entry.closeTimer = setTimeout(() => {
        entry.closeTimer = null;
        if (entry.listeners.size === 0) {
          entries.delete(entry.key);
          closeChannel(entry);
        }
      }, CLOSE_DELAY_MS);
    }
  };
}

/**
 * Shaxsiy hodisalarni (payload bilan) tinglaydi: yopiq `user:<id>` kanali.
 * Kanal reyestri umumiy, shuning uchun `useUserEvents` bilan bir kanalni baham ko'radi.
 */
export function subscribeUserEvents(
  userId: string,
  onEvent: (event: UserEvent) => void,
): () => void {
  return subscribeTopic(
    `user:${userId}`,
    true,
    (_event, payload) => {
      if (isUserEvent(payload)) onEvent(payload);
    },
    () => {},
  );
}

/** Uzilgan kanallarni qayta ulaydi (ilova/tab oldinga qaytganda). */
export function reconnectChannels() {
  if (!supabase.realtime.isConnected()) supabase.realtime.connect();
  entries.forEach((entry) => {
    if (!entry.connected) {
      closeChannel(entry);
      void openChannel(entry);
    }
  });
}

// ---------------------------------------------------------------------------
// Signallarni birlashtirish: birinchi signal darhol, 1 soniya ichidagi keyingilari
// bitta qo'shimcha so'rovga birlashadi (ro'yxat kechikmasdan yangilanadi, lekin
// ko'p signal ketma-ket kelsa so'rovlar ko'paymaydi).
// ---------------------------------------------------------------------------
function createCoalescer(fn: () => void, ms: number) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending = false;
  const arm = () => {
    timer = setTimeout(() => {
      timer = null;
      if (pending) {
        pending = false;
        fn();
        arm();
      }
    }, ms);
  };
  return {
    trigger() {
      if (timer) {
        pending = true;
        return;
      }
      fn();
      arm();
    },
    cancel() {
      if (timer) clearTimeout(timer);
      timer = null;
      pending = false;
    },
  };
}

function invalidateKeys(qc: QueryClient, keys: readonly QueryKey[]) {
  for (const queryKey of keys) void qc.invalidateQueries({ queryKey });
}

// ---------------------------------------------------------------------------
// Umumiy hook
// ---------------------------------------------------------------------------
function useLive(
  topic: string | undefined,
  isPrivate: boolean,
  event: string | undefined, // undefined = har qanday hodisa
  keys: readonly QueryKey[],
): LiveState {
  const qc = useQueryClient();
  const keysRef = useRef<readonly QueryKey[]>(keys);
  useEffect(() => {
    keysRef.current = keys;
  });

  const [connected, setConnected] = useState(false);
  const [silentFor, setSilentFor] = useState<string | null>(null); // qaysi mavzu "jim" qolgan

  useEffect(() => {
    if (!topic) return;

    const coalescer = createCoalescer(() => invalidateKeys(qc, keysRef.current), COALESCE_MS);

    let silenceTimer: ReturnType<typeof setTimeout> | null = null;
    const armSilence = () => {
      if (silenceTimer) clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => setSilentFor(topic), SILENCE_MS);
    };
    armSilence();

    let prev = false;
    let initial = true;
    const unsubscribe = subscribeTopic(
      topic,
      isPrivate,
      (ev) => {
        if (event && ev !== event) return;
        setSilentFor(null);
        armSilence();
        coalescer.trigger();
      },
      (isConnected) => {
        setConnected(isConnected);
        // Uzilish paytida o'tkazib yuborilgan o'zgarishlar uchun: ulanganda bir marta yangilaymiz
        if (isConnected && !prev && !initial) coalescer.trigger();
        prev = isConnected;
      },
    );
    initial = false;

    return () => {
      unsubscribe();
      coalescer.cancel();
      if (silenceTimer) clearTimeout(silenceTimer);
    };
  }, [topic, isPrivate, event, qc]);

  const active = !!topic;
  const polling = active && (!connected || silentFor === topic);

  // Zaxira polling: kanal ishlamasa yoki uzoq jim bo'lsa
  useEffect(() => {
    if (!polling) return;
    const id = setInterval(() => invalidateKeys(qc, keysRef.current), POLL_MS);
    return () => clearInterval(id);
  }, [polling, qc]);

  return { connected: active && connected, polling };
}

// ---------------------------------------------------------------------------
// Ommaviy hook'lar
// ---------------------------------------------------------------------------

/**
 * Yo'nalish navbati o'zgarganda `keys` (default: shu yo'nalish navbati query'si)
 * ni yangilaydi. Ochiq kanal: kirmagan foydalanuvchi ham tinglaydi.
 */
export function useRouteQueueRealtime(
  routeId: string | undefined,
  keys?: readonly QueryKey[],
): LiveState {
  return useLive(
    routeId ? `route:${routeId}` : undefined,
    false,
    "queue_changed",
    keys ?? [queryKeys.passenger.routeQueue(routeId)],
  );
}

/**
 * Shaxsiy hodisalar (yopiq kanal): faol band va haydovchi navbati yangilanadi.
 */
export function useUserEvents(userId: string | undefined): LiveState {
  return useLive(userId ? `user:${userId}` : undefined, true, undefined, [
    queryKeys.passenger.activeBooking(userId),
    queryKeys.passenger.latestBooking(userId),
    queryKeys.driver.queue,
  ]);
}

/**
 * Ilova (Android) yoki tab (web) oldinga qaytganda: kanallarni qayta ulaydi va
 * jonli query'larni yangilaydi. Ildiz layout'da bir marta chaqiriladi.
 */
export function useRealtimeResume() {
  const qc = useQueryClient();

  useEffect(() => {
    let last = 0;
    const onResume = () => {
      const now = Date.now();
      if (now - last < 1000) return; // focus + visibilitychange takrorlanishidan himoya
      last = now;
      reconnectChannels();
      void qc.invalidateQueries({ queryKey: ["passenger"] });
      void qc.invalidateQueries({ queryKey: ["driver"] });
    };

    const cleanups: (() => void)[] = [];

    if (Platform.OS === "web") {
      if (typeof document !== "undefined") {
        const onVisible = () => {
          if (document.visibilityState === "visible") onResume();
        };
        document.addEventListener("visibilitychange", onVisible);
        window.addEventListener("focus", onResume);
        cleanups.push(() => {
          document.removeEventListener("visibilitychange", onVisible);
          window.removeEventListener("focus", onResume);
        });
      }
    } else {
      const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") onResume();
      });
      cleanups.push(() => sub.remove());
    }

    return () => cleanups.forEach((c) => c());
  }, [qc]);
}