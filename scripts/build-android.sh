#!/usr/bin/env bash
# Android APK.
#   ./scripts/build-android.sh          -> EAS Build (bulutda, sodda; tavsiya)
#   ./scripts/build-android.sh local    -> lokal (JDK 17 + Android SDK kerak)
# Env: mobile/.env.staging.local yoki shell (EXPO_PUBLIC_SUPABASE_URL va _PUBLISHABLE_KEY).
# EAS rejimida env EAS'da saqlanadi (docs/build.md), lokal rejimda shu yerdan olinadi.
set -euo pipefail
cd "$(dirname "$0")/../mobile"

MODE="${1:-eas}"

case "$MODE" in
  eas)
    npx eas-cli@latest build -p android --profile "${EAS_PROFILE:-preview}"
    ;;
  local)
    if [ -f .env.staging.local ]; then
      set -a; . <(tr -d '\r' < .env.staging.local); set +a
    fi
    : "${EXPO_PUBLIC_SUPABASE_URL:?EXPO_PUBLIC_SUPABASE_URL kerak}"
    : "${EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:?EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY kerak}"
    case "$EXPO_PUBLIC_SUPABASE_URL" in
      http://*) echo "Ogohlantirish: http:// manzil release APK'da bloklanadi (https kerak). docs/build.md ni o'qing." ;;
    esac
    npx expo prebuild -p android --clean
    (cd android && ./gradlew assembleRelease)
    echo
    echo "APK: mobile/android/app/build/outputs/apk/release/app-release.apk"
    ;;
  *)
    echo "Ishlatish: $0 [eas|local]" >&2
    exit 1
    ;;
esac