#!/usr/bin/env bash
# Parallel band qilish sinovi (lokal Supabase). Kalitlar `supabase status` dan olinadi
# va faqat shu jarayon env'ida qoladi (faylga yozilmaydi).
set -euo pipefail
cd "$(dirname "$0")/.."

export PATH="$HOME/.deno/bin:$USERPROFILE/.deno/bin:$PATH"
SUPA="${SUPABASE_CMD:-npx supabase}"
export SUPABASE_AUTH_SMS_TWILIO_AUTH_TOKEN="${SUPABASE_AUTH_SMS_TWILIO_AUTH_TOKEN:-local-dummy-token}"

command -v deno >/dev/null 2>&1 || { echo "Xato: deno o'rnatilmagan (https://deno.com, v2+)" >&2; exit 1; }

STATUS="$($SUPA status -o env)"
get() { echo "$STATUS" | grep -E "^$1=" | head -1 | cut -d= -f2- | tr -d '"' || true; }

SUPABASE_URL="$(get API_URL)"
SUPABASE_PUBLISHABLE_KEY="$(get PUBLISHABLE_KEY)"
[ -n "$SUPABASE_PUBLISHABLE_KEY" ] || SUPABASE_PUBLISHABLE_KEY="$(get ANON_KEY)"
# Auth Admin API uchun avval eski JWT service kalit, bo'lmasa yangi secret kalit
SUPABASE_SERVICE_KEY="$(get SERVICE_ROLE_KEY)"
[ -n "$SUPABASE_SERVICE_KEY" ] || SUPABASE_SERVICE_KEY="$(get SECRET_KEY)"

if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_PUBLISHABLE_KEY" ] || [ -z "$SUPABASE_SERVICE_KEY" ]; then
  echo "Xato: kalitlar topilmadi. Supabase ishga tushganini tekshiring (supabase status)." >&2
  exit 1
fi
export SUPABASE_URL SUPABASE_PUBLISHABLE_KEY SUPABASE_SERVICE_KEY

# -A: faqat lokal sinov; kerak bo'lsa --allow-env --allow-net --allow-read bilan toraytiring
deno test -A supabase/tests/load/concurrent_booking.ts