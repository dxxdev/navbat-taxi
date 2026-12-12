#!/usr/bin/env bash
# Bulutli Supabase'ga migratsiyalar va Edge Function yuborish.
# Oldin: npx supabase login && npx supabase link --project-ref <ref>
set -euo pipefail
cd "$(dirname "$0")/.."

SUPA="${SUPABASE_CMD:-npx supabase}"

[ -f supabase/.temp/project-ref ] || {
  echo "Xato: loyiha bog'lanmagan. Avval: npx supabase link --project-ref <ref>" >&2
  exit 1
}
REF="$(cat supabase/.temp/project-ref)"

echo "Maqsad loyiha: $REF"
read -r -p "Migratsiyalar shu BULUTLI loyihaga qo'llanadi. Davom etamizmi? [y/N] " ans
[ "$ans" = "y" ] || { echo "Bekor qilindi."; exit 1; }

$SUPA db push --dry-run
read -r -p "Yuqoridagi migratsiyalarni qo'llaymizmi? [y/N] " ans2
[ "$ans2" = "y" ] || { echo "Bekor qilindi."; exit 1; }
$SUPA db push

# Edge Function (chaqiruvchi pg_net, JWT yo'q; himoya x-webhook-secret)
$SUPA functions deploy notify --no-verify-jwt

echo
echo "Tayyor. Keyingi qadamlar (docs/staging.md): seed.sql, Auth, Realtime, Vault."