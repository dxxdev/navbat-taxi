# Lokal sozlash: notify (outbox)

## 1. Sirni yarating
```bash
export NOTIFY_WEBHOOK_SECRET="$(openssl rand -hex 32)"
cp supabase/functions/.env.example supabase/functions/.env
# supabase/functions/.env ichidagi NOTIFY_WEBHOOK_SECRET= ga shu qiymatni yozing:
echo "NOTIFY_WEBHOOK_SECRET=$NOTIFY_WEBHOOK_SECRET" > supabase/functions/.env
```

## 2. Bazani qurish
```bash
./scripts/dev-up.sh          # yoki: npx supabase db reset
```

## 3. Vault sirlarini kiriting (db reset'dan keyin har safar)
```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v notify_url="http://host.docker.internal:54321/functions/v1/notify" \
  -v webhook_secret="$NOTIFY_WEBHOOK_SECRET" \
  -f scripts/setup-local-vault.sql
```
`psql` yo'q bo'lsa: Studio (http://127.0.0.1:54323) -> SQL Editor'da skriptni oching va
`:'notify_url'`, `:'webhook_secret'` o'rniga qiymatlarni qo'lda yozib ishga tushiring.

Linux'da `host.docker.internal` ishlamasa, kompyuterning LAN IP'sini yozing
(`http://192.168.x.x:54321/functions/v1/notify`).

## 4. Funksiyani ishga tushiring (alohida terminal)
```bash
npx supabase functions serve notify --env-file supabase/functions/.env --no-verify-jwt
```

## 5. Tekshirish
```sql
-- xabar yaratish (haydovchi/yo'lovchi user_id bilan almashtiring)
insert into public.notifications (user_id, type, payload)
values ('<user_id>', 'booking.seated', '{"seats":1}'::jsonb);

select type, status, attempts, sent_at from public.notifications order by created_at desc limit 5;
-- pg_net javoblari (HTTP status kodlari):
select id, status_code, error_msg from net._http_response order by id desc limit 5;
```
Funksiya o'chiq bo'lsa xabar `pending` qoladi; ishga tushgach, cron (har daqiqa) qayta yuboradi.
Cron: `docs/sql-snippets/cron_status.sql` (jobname = 'retry_notifications').

## Muammolar
- `status_code` 401: Vault'dagi sir `.env` dagi bilan bir xil emas.
- `status_code` 401, lekin sarlavha to'g'ri: `config.jsonc` da `verify_jwt` o'chirilmagan
  (serve'ni `--no-verify-jwt` bilan ishga tushiring).
- `error_msg` "could not resolve host": `notify_url` dagi host konteynerdan ko'rinmaydi.
- Hosted loyiha uchun: Vault'ga haqiqiy funksiya URL'i va sirni kiriting, funksiyani
  `supabase functions deploy notify --no-verify-jwt`, sirni `supabase secrets set NOTIFY_WEBHOOK_SECRET=...`.