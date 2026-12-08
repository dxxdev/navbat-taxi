import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

import { config } from "@/core/config";
import type { Database } from "@/types/database";

const url = config.supabaseUrl;
const publishableKey = config.supabasePublishableKey;

if (!publishableKey) {
  throw new Error("EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY .env.local da bo'lishi kerak");
}
// Release build jimgina lokal manzilga ulanib qolmasligi uchun
if (!__DEV__ && !config.hasExplicitUrl) {
  throw new Error("Release build uchun EXPO_PUBLIC_SUPABASE_URL majburiy");
}

// Web'da server tomonida render (SSR) paytida window yo'q — saqlash o'chiriladi
const isServer = Platform.OS === "web" && typeof window === "undefined";

export const supabase = createClient<Database>(url, publishableKey, {
  auth: {
    storage: isServer ? undefined : AsyncStorage,
    autoRefreshToken: !isServer,
    persistSession: !isServer,
    detectSessionInUrl: false,
  },
});

// Native'da ilova fonga ketganda tokenni yangilashni to'xtatamiz
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}