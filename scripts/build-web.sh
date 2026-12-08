#!/usr/bin/env bash
# Web build -> mobile/dist
#   Staging/production: mobile/.env.staging.local (yoki shell env) kerak:
#     EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, [EXPO_PUBLIC_SHOW_TEST_WAITS=1]
#   Lokal sinov (faqat shu kompyuterda ishlaydi): USE_LOCAL_ENV=1 ./scripts/build-web.sh
set -euo pipefail
cd "$(dirname "$0")/../mobile"

ENV_FILE=".env.staging.local"
LOCAL="${USE_LOCAL_ENV:-0}"

if [ "$LOCAL" != "1" ]; then
  # CRLF (Windows) bo'lsa ham o'qiladi. Shell qiymatlari .env.local dan ustun turadi
  if [ -f "$ENV_FILE" ]; then
    set -a; . <(tr -d '\r' < "$ENV_FILE"); set +a
    echo "Muhit: mobile/$ENV_FILE"
  fi
  if [ -z "${EXPO_PUBLIC_SUPABASE_URL:-}" ] || [ -z "${EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:-}" ]; then
    echo "Xato: EXPO_PUBLIC_SUPABASE_URL va EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY kerak (mobile/$ENV_FILE)." >&2
    exit 1
  fi
  case "$EXPO_PUBLIC_SUPABASE_URL" in
    *127.0.0.1*|*localhost*|*10.0.2.2*|*192.168.*)
      echo "Xato: lokal manzil ($EXPO_PUBLIC_SUPABASE_URL) staging build'ga tushmasin. Lokal sinov: USE_LOCAL_ENV=1" >&2
      exit 1 ;;
  esac
else
  echo "Diqqat: mobile/.env.local (lokal Supabase) ishlatiladi; dist faqat shu kompyuterda ishlaydi."
fi

rm -rf dist
npx expo export -p web

test -f dist/index.html || { echo "Xato: dist/index.html yo'q" >&2; exit 1; }
[ -f dist/_redirects ] || echo "Ogohlantirish: dist/_redirects yo'q (mobile/public/_redirects ni tekshiring)."
if [ "$LOCAL" != "1" ] && ! grep -rqF "$EXPO_PUBLIC_SUPABASE_URL" dist/_expo 2>/dev/null; then
  echo "Ogohlantirish: bundle ichida Supabase URL topilmadi, env to'g'ri o'qilganini tekshiring."
fi

echo
echo "Tayyor: mobile/dist"
echo "Lokal ko'rish (SPA):  npx serve mobile/dist -s -l 8081"