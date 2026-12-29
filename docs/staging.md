# Staging (Supabase Cloud) — ixtiyoriy

Maqsad: demo'ni lokal kompyutersiz ko'rsatish. **Staging'ga haqiqiy foydalanuvchi ma'lumotlari qo'yilmaydi** (faqat sinov raqamlari).

Hujjatlar: Supabase CLI va Dashboard o'zgarib turadi, nomlar hozirgi hujjat bo'yicha tekshirilsin.

## 1. Loyiha

1. https://supabase.com/dashboard → New project (parolni saqlang). Project ref: `Project Settings → General`.
2. Repozitoriy ildizida:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>
   ```

## 2. Baza

```bash
npx supabase db push --dry-run     # nima qo'llanishini ko'rish
npx supabase db push
```
- Migratsiyalar `postgis`, `pg_cron`, `pg_net`, `vault` dan foydalanadi. Kengaytma xatosi bo'lsa: Dashboard → Database → Extensions'dan yoqing, `db push` ni qayta ishga tushiring.
- `seed.sql` (Toshkent, vokzal, 3 yo'nalish) yo'nalishlar uchun kerak. `db push` odatda seed'ni ishlatmaydi: CLI'ning `--include-seed` bayrog'ini tekshiring yoki `supabase/seed.sql` ni SQL Editor'da bir marta ishga tushiring (idempotent).
- `cron.job` da `expire_bookings` va `retry_notifications` borligini tekshiring.

## 3. Realtime

Dashboard → Project Settings → Realtime: **"Allow public access"** yoqilgan bo'lsin, aks holda kirmagan yo'lovchi uchun ochiq `route:*` kanallari ishlamaydi (ilova zaxira polling'ga tushadi).

## 4. Edge Function `notify` va Vault

```bash
SECRET="$(openssl rand -hex 32)"     # YANGI sir; lokal sirni qayta ishlatmang
npx supabase functions deploy notify --no-verify-jwt
npx supabase secrets set NOTIFY_WEBHOOK_SECRET="$SECRET"
echo "$SECRET"                        # keyingi qadam uchun nusxa oling
```
Studio → SQL Editor (natijani **saqlamang / snippet qilmang**):
```sql
select vault.create_secret('https://<ref>.supabase.co/functions/v1/notify', 'notify_url', 'notify manzili');
select vault.create_secret('<SECRET>', 'notify_webhook_secret', 'notify webhook siri');
```
Tekshirish: `docs/sql-snippets/` dagi so'rovlar, `select status, attempts from public.notifications order by created_at desc limit 5;` → `sent`.

## 5. Auth: Telefon raqam va Telegram Bot orqali tasdiqlash (OTP)

Dashboard → Authentication:
1. **Phone** provayderi yoqilgan, SMS confirmations yoqilgan (`enable_confirmations = true`).
2. Send SMS Hook sozlangan: Edge Function `send-sms` ga yo'naltirilgan va Vault'da `SEND_SMS_HOOK_SECRET` siri saqlangan.
3. Telegram Bot (@BotFather) yaratilgan va uning webhook'i `telegram-bot` Edge Function ga ulangan (`TELEGRAM_WEBHOOK_SECRET` bilan).
4. Password min length: 8.

Test: ilovada `/register` → Telegram botni ochish → kontaktni ulashish → telefon raqam va parol kiritish → Telegram'ga kelgan 6 xonali kodni kiritib tasdiqlash.

### Zaxira variant: SMS ishlamasa — email + parol (faqat staging)

Agar Dashboard provayder talab qilib, placeholder qabul qilmasa:
- Auth → Providers → Email: yoqilgan, "Confirm email" o'chirilgan.
- Ilovada **staging uchun vaqtinchalik** `app/(auth)/login-email.tsx` ekrani: `EXPO_PUBLIC_AUTH_FALLBACK=email` bo'lsa, login sahifasida "Email bilan kirish" havolasi chiqadi; ekran `supabase.auth.signUp` / `signInWithPassword` ni chaqiradi. Qolgan oqim (rol tanlash, guard) o'zgarmaydi: `handle_new_user` trigger'i `phone = null` bilan profil yaratadi, shuning uchun ilovada haydovchi/yo'lovchi telefoni ko'rinmaydi ("Qo'ng'iroq" chiqmaydi).
- Production'da bu ekran yo'q qilinadi.
Bu ~50 qator kod. Kerak bo'lsa keyingi xabarda yozaman; hozircha tavsif.

## 6. Settings

Demo uchun standart: `driver.auto_approve = true`, `queue.geofence_enabled = false`, `booking.wait_options_min = [1,5,15,30,60]`. Production'dan oldin `1` va `5` ni olib tashlang:
```sql
update public.settings set value = '[15, 30, 60]'::jsonb where key = 'booking.wait_options_min';
```

## 7. Web hosting

```bash
./scripts/build-web.sh               # mobile/.env.staging.local dan
# Netlify (eng sodda): dist papkasini app.netlify.com/drop ga tashlang yoki:
npx netlify-cli deploy --dir mobile/dist --prod
```
`_redirects` build bilan birga ketadi. Vercel / Firebase uchun `docs/build.md`.

## 8. Android APK (ichki tarqatish)

```bash
./scripts/build-android.sh           # EAS preview profili (docs/build.md)
```
EAS bergan havola yoki QR'ni jamoaga yuboring. APK https staging bilan ishlaydi.

## Xavfsizlik ro'yxati

- [ ] Secret/service kalit hech qayerda yo'q (faqat publishable).
- [ ] `supabase/snippets/` repozitoriyda emas; webhook siri yangi.
- [ ] Staging'da faqat sinov raqamlari.
- [ ] `mobile/.env.staging.local` git'ga tushmaydi (`.env*.local`).