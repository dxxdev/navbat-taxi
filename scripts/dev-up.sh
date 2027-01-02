#!/usr/bin/env bash
# Lokal Supabase'ni ishga tushirish va bazani noldan qurish
set -euo pipefail
cd "$(dirname "$0")/.."

# CLI global o'rnatilmagan bo'lsa npx ishlatiladi
export SUPABASE_CMD="${SUPABASE_CMD:-npx supabase}"
SUPA="$SUPABASE_CMD"

# config.toml dagi env(...) uchun soxta token (lokalda SMS yuborilmaydi)
export SUPABASE_AUTH_SMS_TWILIO_AUTH_TOKEN="${SUPABASE_AUTH_SMS_TWILIO_AUTH_TOKEN:-local-dummy-token}"

$SUPA start
$SUPA db reset
./scripts/sync-env.sh

echo "========================================================="
echo "Supabase lokal muhit muvaffaqiyatli ishga tushdi!"
echo "Send-sms va telegram-bot Edge Function'larni ishga tushirish uchun"
echo "alohida terminalda quyidagi buyruqni bajaring:"
echo "  npx supabase functions serve send-sms --env-file supabase/functions/.env --no-verify-jwt"
echo "  npx supabase functions serve telegram-bot --env-file supabase/functions/.env --no-verify-jwt"
echo "Host-Docker tarmoq ulanishini tekshirish uchun:"
echo "  docker exec supabase_auth_navbat-taxi nc -zv host.docker.internal 54321"
echo "========================================================="