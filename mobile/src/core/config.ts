import { Platform } from "react-native";

// URL berilmasa: Android emulyatorda host kompyuter 10.0.2.2 orqali ko'rinadi
const defaultUrl =
  Platform.OS === "android" ? "http://10.0.2.2:54321" : "http://127.0.0.1:54321";

// Eslatma: EXPO_PUBLIC_* qiymatlari faqat to'g'ridan-to'g'ri
// process.env.NOM ko'rinishida yozilsa bundle'ga joylanadi.
const envUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

export const config = {
  supabaseUrl: envUrl || defaultUrl,
  supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  telegramBotUsername: process.env.EXPO_PUBLIC_TELEGRAM_BOT_USERNAME ?? "navbattaxibot",
  /** URL aniq berilganmi (release build'da majburiy) */
  hasExplicitUrl: !!envUrl,
  /** 1 va 5 daqiqalik kutish variantlari: dev yoki staging demo (EXPO_PUBLIC_SHOW_TEST_WAITS=1) */
  showTestWaits: __DEV__ || process.env.EXPO_PUBLIC_SHOW_TEST_WAITS === "1",
};

export const isSupabaseKeyMissing = config.supabasePublishableKey === "";
