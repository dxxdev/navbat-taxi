# Telegram Bot va Telefon Raqamni Tasdiqlash (OTP) Qo'llanmasi

Ushbu qo'llanma NavbatTaxi tizimida Telegram bot orqali telefon raqamni tasdiqlash va OTP kodlarni qabul qilish jarayonini lokal va production muhitda sozlash bo'yicha ko'rsatmalarni o'z ichiga oladi.

## 1. Talablar va Muhit O'zgaruvchilari (Environment Variables)

Tizim ishga tushishi uchun quyidagi sirlar va o'zgaruvchilar kerak:

### Supabase Edge Functions (`supabase/functions/.env` va root `.env`)
- `TELEGRAM_BOT_TOKEN`: BotFather'dan olingan Telegram bot tokeni (masalan, `123456:ABC-DEF...`).
- `TELEGRAM_WEBHOOK_SECRET`: Telegram webhook so'rovlarini himoya qilish uchun maxfiy string (masalan, random hex).
- `SEND_SMS_HOOK_SECRET`: Supabase Auth Send SMS hook imzosini (`standardwebhooks`) tekshirish uchun maxfiy string (`v1,whsec_...` formatida yoki 32+ belgili).

### Mobile Ilova (`mobile/.env.local`)
- `EXPO_PUBLIC_TELEGRAM_BOT_USERNAME`: Telegram botingizning username'i (masalan, `navbattaxibot`, `@` belgisisiz).

---

## 2. Telegram Botni Yaratish va Sozlash

1. **BotFather orqali bot ochish**:
   - Telegram'da `@BotFather` ga yozing: `/newbot`.
   - Bot nomini va username'ini kiriting (masalan, `NavbatTaxiBot`, `navbattaxibot`).
   - Olingan tokenni `TELEGRAM_BOT_TOKEN` sifatida saqlang.

2. **Webhookni ulash (Lokal yoki Staging)**:
   Lokal muhitda test qilish uchun lokal serveringizni tashqi tarmoqqa chiqarish kerak (masalan, `ngrok` yoki `cloudflared` orqali):
   ```bash
   ngrok http 54321
   ```
   So'ng Telegram Bot API orqali webhookni o'rnating:
   ```bash
   curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{
       "url": "<NGROK_URL>/functions/v1/telegram-bot",
       "secret_token": "<TELEGRAM_WEBHOOK_SECRET>"
     }'
   ```

---

## 3. Supabase Konfiguratsiyasi (`supabase/config.jsonc`)

Auth hook va SMS sozlamalari `supabase/config.jsonc` faylida ko'rsatilgan:

```json
  "auth": {
    "sms": {
      "enabled": true,
      "enable_confirmations": true,
      "template": "Your code is {{ .Code }}",
      "max_frequency": "60s"
    },
    "hook": {
      "send_sms": {
        "enabled": true,
        "uri": "http://host.docker.internal:54321/functions/v1/send-sms",
        "secrets": "env(SEND_SMS_HOOK_SECRET)"
      }
    }
  }
```

---

## 4. Lokal Ishga Tushirish va Test Qilish

1. **Supabase'ni ishga tushirish**:
   ```bash
   ./scripts/dev-up.sh
   ```
   Bu buyruq Docker konteynerlarini ko'taradi, migratsiyalarni (jumladan `telegram_contacts` jadvalini) qo'llaydi va `seed.sql` ni yuklaydi.

2. **Edge Function'larni lokal ishlatish**:
   ```bash
   npx supabase functions serve telegram-bot --env-file supabase/functions/.env --no-verify-jwt
   npx supabase functions serve send-sms --env-file supabase/functions/.env --no-verify-jwt
   ```

3. **Ma'lumotlar bazasi testlari (pgTAP)**:
   ```bash
   npx supabase test db
   ```
   Barcha testlar, jumladan `11_telegram_contacts.test.sql` muvaffaqiyatli o'tishi kerak.

4. **Mobile Ilovani Ishga Tushirish**:
   ```bash
   cd mobile
   npm install
   npx expo start
   ```
   Ilovada `/register` sahifasiga o'tib, "Telegram botni ochish" tugmasi orqali botga o'ting, kontaktni ulashing va ro'yxatdan o'ting.
