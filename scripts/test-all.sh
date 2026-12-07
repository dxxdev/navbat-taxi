#!/usr/bin/env bash
# Barcha tekshiruvlar: pgTAP, Deno yuk testi, typecheck, lint, jest.
# Hammasi oxirigacha ishlaydi, oxirida xulosa chiqadi; biror qadam yiqilsa chiqish kodi 1.
# RESET_DB=1 ./scripts/test-all.sh  -> boshida `supabase db reset` (lokal ma'lumot o'chadi!)
cd "$(dirname "$0")/.."
ROOT="$(pwd)"

export SUPABASE_CMD="${SUPABASE_CMD:-npx supabase}"
SUPA="$SUPABASE_CMD"
export SUPABASE_AUTH_SMS_TWILIO_AUTH_TOKEN="${SUPABASE_AUTH_SMS_TWILIO_AUTH_TOKEN:-local-dummy-token}"

PASSED=(); FAILED=()
run() {
  local name="$1"; shift
  echo; echo "=================== $name ==================="
  if "$@"; then PASSED+=("$name"); else FAILED+=("$name"); fi
}

if [ "${RESET_DB:-0}" = "1" ]; then
  run "db reset" $SUPA db reset
else
  echo "Eslatma: pgTAP testlari 998900000001.. kabi telefonlardan foydalanadi. Lokal bazada shu raqamli"
  echo "haqiqiy hisoblar bo'lsa to'qnashadi; bunda RESET_DB=1 bilan ishga tushiring."
fi

run "1/5 pgTAP (supabase test db)"  $SUPA test db
run "2/5 Deno (parallel band)"      "$ROOT/scripts/run-load-test.sh"
run "3/5 typecheck"                 bash -c "cd '$ROOT/mobile' && npm run typecheck"
run "4/5 lint"                      bash -c "cd '$ROOT/mobile' && npm run lint"
run "5/5 jest"                      bash -c "cd '$ROOT/mobile' && npm test -- --ci"

echo; echo "=================== XULOSA ==================="
for n in "${PASSED[@]:-}"; do [ -n "$n" ] && echo "  OK    $n"; done
for n in "${FAILED[@]:-}"; do [ -n "$n" ] && echo "  XATO  $n"; done
[ "${#FAILED[@]}" -eq 0 ]