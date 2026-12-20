import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

import type { RouteQueue } from "@/data/passenger";

const key = (routeId: string) => `passenger.queue.${routeId}`;

// Oxirgi muvaffaqiyatli navbat nusxasi. Haydovchi telefoni qurilmada saqlanmaydi.
export async function writeQueueCache(routeId: string, data: RouteQueue) {
  const safe: RouteQueue = {
    ...data,
    items: data.items.map((i) => ({ ...i, driver: { ...i.driver, phone: null } })),
  };
  try {
    await AsyncStorage.setItem(key(routeId), JSON.stringify(safe));
  } catch {
    // Xotira to'lgan yoki mavjud emas: kesh ixtiyoriy
  }
}

export async function readQueueCache(routeId: string): Promise<RouteQueue | null> {
  try {
    const raw = await AsyncStorage.getItem(key(routeId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RouteQueue>;
    if (!parsed || !Array.isArray(parsed.items) || typeof parsed.updated_at !== "string") {
      return null;
    }
    return parsed as RouteQueue;
  } catch {
    return null;
  }
}

/** Keshni o'qiydi; yangi javob kelganda yozib qo'yadi */
export function useQueueCache(
  routeId: string | undefined,
  fresh: RouteQueue | undefined,
): RouteQueue | null {
  const [cached, setCached] = useState<RouteQueue | null>(null);

  useEffect(() => {
    if (!routeId) return;
    let alive = true;
    void readQueueCache(routeId).then((v) => {
      if (alive) setCached(v);
    });
    return () => {
      alive = false;
    };
  }, [routeId]);

  useEffect(() => {
    if (routeId && fresh) void writeQueueCache(routeId, fresh);
  }, [routeId, fresh]);

  return cached;
}