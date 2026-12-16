# NavbatTaksi

Vokzaldagi yo'nalishli taksi navbatini raqamlashtiruvchi ilova. Haydovchi vokzalda yo'nalishi va bo'sh o'rindiqlarini e'lon qilib navbatga yoziladi; yo'lovchi vokzalga kelmasdan navbatdagi mashinalarni ko'rib, o'rindiq band qiladi; belgilangan vaqtda kelmasa, band avtomatik bekor bo'ladi va o'rindiq boshqalarga ochiladi.

## Loyiha haqida

Hozirgi maqsad — xomaki prototip (proof of concept). U 4 ta asosiy funksiyani qamrab oladi:

1. Rollarga bo'lingan ro'yxatdan o'tish (yo'lovchi / haydovchi).
2. Haydovchining yo'nalish va bo'sh o'rinlarni e'lon qilishi (navbatga yozilishi).
3. Yo'lovchining navbatdagi mashinadan o'rindiq band qilishi.
4. Yo'lovchi vaqtida kelmasa, bandning avtomatik bekor qilinishi.

### Foydalanuvchi rollari

**Yo'lovchi**

- Yo'nalishni tanlaydi va navbatdagi mashinalarni ko'radi (ro'yxatdan o'tmasdan ham; haydovchi telefoni faqat kirganlarga ko'rinadi).
- O'rindiq band qiladi (1..4 o'rindiq, kutish vaqtini tanlaydi). Band qilish uchun kirish kerak.
- Faol bandini teskari taymer bilan ko'radi va bekor qiladi.
- Band tugagach (muddati o'tdi, "Keldi" bosildi, mashina chiqib ketdi) natijani ko'radi.

**Haydovchi**

- Yo'nalish, mashina, o'rindiq soni va narxni e'lon qilib navbatga yoziladi.
- O'z navbat o'rnini, oldingi va keyingi mashinani ko'radi.
- O'rindiqlarni boshqaradi (+1 / −1).
- Band qilgan yo'lovchilarni ko'radi: "Keldi" deb belgilaydi yoki qo'ng'iroq qiladi.
- "Yo'lga chiqdim" yoki "Navbatdan chiqish" orqali reysni yopadi.

Bir hisob — bitta rol (ro'yxatdan o'tishda tanlanadi).

## Texnologiyalar

### Mijoz (`mobile/`)

- React Native + Expo (TypeScript, strict)
- Expo Router (navigatsiya)
- TanStack Query (server holati)
- React Native Paper (Material 3)
- Supabase JS
- expo-crypto (idempotentlik kaliti uchun UUID)
- Inter shrifti (`@expo-google-fonts/inter`), dizayn tokenlari Figma'dan

### Backend (`supabase/`)

- PostgreSQL + PostGIS
- Supabase Auth (username + parol; ichki email `username@navbattaxi.uz`)
- Supabase Realtime
- Supabase Storage
- Supabase Edge Functions (Deno)
- pgTAP (ma'lumotlar bazasi testlari)

Barcha amallar PostgreSQL funksiyalari (RPC) orqali bajariladi; jadvallarga to'g'ridan-to'g'ri yozilmaydi (RLS yoqilgan).

### Ishlab chiqish vositalari

- Git, GitHub, Visual Studio Code
- Supabase CLI + Docker (lokal)

## Platformalar

- Android
- Web (react-native-web)

## Loyiha holati

> Prototip ustida ish davom etmoqda.

- [x] Loyihani rejalashtirish
- [x] Expo loyihasini sozlash
- [x] Navigatsiya
- [x] UI komponentlari (Paper, Material 3)
- [x] Dizayn asoslari (Figma tokenlari: ranglar, Inter shrifti, oraliq, radius, soya)
- [x] Supabase integratsiyasi
- [x] Autentifikatsiya va rollar
- [x] Username + parol bilan ro'yxatdan o'tish va kirish (sizib chiqqan parollarni tekshirish bilan)
- [x] Haydovchi funksiyalari (navbatga yozilish, navbat ekrani)
- [x] Yo'lovchi RPC'lari (backend): navbatni ko'rish, band qilish, bekor qilish
- [x] Yo'lovchi ekranlari: yo'nalish tanlash va navbat ro'yxati
- [x] Yo'lovchi ekranlari: band qilish va faol band
- [x] Bandlarni avtomatik bekor qilish (cron, DB)
- [x] Realtime yangilanishlar (Broadcast + zaxira polling)
- [x] Bildirishnomalar outbox'i (Edge Function `notify` stub) va ilova ichidagi xabarlar
- [x] Testlash: pgTAP (11 fayl, 184 test), parallel band qilish sinovi (Deno), ilova testlari (jest-expo)
- [x] Bulutli Supabase'ga joylash skripti (`scripts/deploy-cloud.sh`) va staging qo'llanmasi
- [ ] Android build (EAS preview APK yig'ildi; telefonda ishga tushmayapti, sabab aniqlanmoqda: `docs/build.md`)
- [ ] Web deploy

## Ishga tushirish

### Talablar

- Node.js (LTS)
- npm
- Git
- Docker (lokal Supabase uchun)
- Supabase CLI

### O'rnatish

Repozitoriyni yuklab oling:

```bash
git clone https://github.com/dxxdev/navbat-taxi.git
cd navbat-taxi
```

Lokal Supabase'ni ishga tushiring va bazani noldan quring (migratsiyalar + seed + `mobile/.env.local`):

```bash
./scripts/dev-up.sh
```

Mijoz paketlarini o'rnating:

```bash
cd mobile
npm install
```

Muhit o'zgaruvchilarini sozlang (quyida), so'ng:

```bash
npx expo start            # dev server
npx expo start --web      # web
npx expo start --android  # Android
```

### Muhit o'zgaruvchilari

`mobile/.env.local` fayliga yoziladi (repozitoriyga qo'shilmaydi; `scripts/sync-env.sh` uni avtomatik yaratadi):

```env
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

`EXPO_PUBLIC_` qiymatlari ilova ichiga tushadi, shuning uchun bu yerga hech qachon secret kalit qo'yilmaydi. Secret kalitlar mijoz kodiga va repozitoriyga kiritilmaydi.

Android emulyatorida lokal Supabase manzili `10.0.2.2` orqali, jismoniy qurilmada kompyuterning lokal IP manzili orqali beriladi.

### Foydali buyruqlar

```bash
# DB turlarini yangilash (har bir migratsiyadan keyin; mobile/ ichida)
npm run gen:types

# Yangi migratsiya
npx supabase migration new <nom>

# Bazani noldan qayta qurish (barcha migratsiyalar + seed)
npx supabase db reset

# Lokal Supabase'ni zaxirasiz to'xtatish (start paytida "already exists" xatosi chiqsa)
npx supabase stop --no-backup
./scripts/dev-up.sh

# Ma'lumotlar bazasi testlari (pgTAP)
npx supabase test db

# Parallel band qilish sinovi (Deno v2+ kerak, lokal Supabase ishlab turishi shart)
./scripts/run-load-test.sh

# Ilova testlari (mobile/ ichida)
npm test

# Hammasi bitta buyruq bilan (toza baza uchun RESET_DB=1 bilan)
./scripts/test-all.sh

# Tekshiruvlar (mobile/ ichida)
npx tsc --noEmit
npx expo lint
```

Baza o'zgarishi faqat yangi migratsiya fayli orqali kiritiladi; mavjud migratsiya tahrirlanmaydi.

## Testlash

| Qatlam    | Qayerda                                     | Nimani tekshiradi                                                                                                               |
| --------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| pgTAP     | `supabase/tests/database/01..10`            | RLS, RPC'lar, to'liq oqim (haydovchi -> band -> "Keldi"), "+1" band joyni egallamasligi, `driver_leave_queue`, RLS regressiyasi |
| Deno      | `supabase/tests/load/concurrent_booking.ts` | 50 yo'lovchi 1 ta joyga: aynan 1 ta muvaffaqiyat; 10 ta parallel bir xil `idempotency_key`: 1 ta band                           |
| jest-expo | `mobile/src/**/*.test.ts(x)`                | xato kodlari, narx formati, `useCountdown`, `guards`, `redirect`, `ConfirmDialog`, `FareField`, `SeatStepper`                   |

- Hammasi: `./scripts/test-all.sh` (`RESET_DB=1` bilan avval baza qayta quriladi).
- Yuk testi faqat lokal Supabase uchun; secret kalit `supabase status` dan olinadi va faqat jarayon env'ida turadi.
- Yuk testi uchun `supabase/config.jsonc` da `auth.rate_limit.sign_in_sign_ups` oshirilgan (1000). Production konfigiga ko'chirmang.
- Natijalar va topilgan xatolar: `docs/test-report.md`.
- Windows: `npm install` ba'zan optional paketlarni o'tkazib yuboradi. `mobile/.npmrc` da `legacy-peer-deps=true` bor; `@unrs/resolver-binding-win32-x64-msvc` ni qo'lda o'rnatish kerak bo'lishi mumkin (`npm install --no-save ...`).

## Sinov hisoblari

Ro'yxatdan o'tish username + parol orqali, SMS yo'q. Sinov uchun oldindan tayyor hisob shart emas: `/register` da yangi username va parol kiriting (3–20 belgi, `a–z`, `0–9`, `_`; parol kamida 8 belgi).

- Parol sizib chiqqan bo'lmasligi kerak: `12345678`, `password` kabilar rad etiladi. Sinov uchun noyob parol ishlating, masalan `Navbat-Test-7391`.
- Hisobni qayta boshlash: `npx supabase db reset`.
- Eslatma: `docs/test-accounts.md` va `docs/demo-script.md` hali eski telefon + OTP oqimiga yozilgan, ular keyingi qismda yangilanadi.

## Autentifikatsiya (username + parol)

Supabase Auth'da "username" tushunchasi yo'q, shuning uchun u ichki email'ga aylantiriladi: `ali_123` -> `ali_123@navbattaxi.uz`. Foydalanuvchi email'ni ko'rmaydi.

- **Username qoidasi:** 3–20 belgi, kichik lotin harflari, raqamlar va `_`. Doim kichik harfda saqlanadi. Qoida ikki joyda bir xil bo'lishi shart: `src/core/username.ts` (`USERNAME_RE`) va migratsiya `username_auth` dagi `ck_profiles_username`.
- **Saqlash:** `profiles.username` (unikal, foydalanuvchi o'zgartira olmaydi). Trigger `private.handle_new_user()` uni `raw_user_meta_data` dan oladi.
- **Ro'yxatdan o'tish** (`app/(auth)/register.tsx`): "Parolni tasdiqlang" FAQAT tugma bosilganda parol bilan solishtiriladi (yozish paytida emas). Mos kelmasa so'rov yuborilmaydi. Band username (`user_already_exists`) o'zbekcha xatoga o'giriladi (`USERNAME_TAKEN`).
- **Kirish** (`app/(auth)/login.tsx`): `signInWithPassword` ichki email bilan.
- **Sizib chiqqan parollar** (`src/core/pwned.ts`): Have I Been Pwned "Pwned Passwords" API'si, k-anonymity: parolning o'zi emas, faqat SHA-1 ning dastlabki 5 belgisi yuboriladi. Tekshiruv faqat ro'yxatdan o'tishda; xizmat ishlamasa yoki 4 soniyada javob bermasa, ro'yxatdan o'tishga ruxsat beriladi.
- **Cheklovlar:** parolni tiklash yo'q (email haqiqiy emas); mijoz tekshiruvini API'ga to'g'ridan-to'g'ri murojaat aylanib o'tadi, production'da Supabase "Prevent use of leaked passwords" (Pro reja) ham yoqilsin; hosted Supabase soxta email domenini rad etsa, `USERNAME_DOMAIN` ni almashtiring.

## Marshrutlar va kirish himoyasi

| Yo'l                                    | Kimga ochiq            |
| --------------------------------------- | ---------------------- |
| `/passenger`                            | hamma (kirmasdan ham)  |
| `/passenger/queue/[routeId]`            | hamma (kirmasdan ham)  |
| `/passenger/book/[entryId]?routeId=...` | faqat kirgan yo'lovchi |
| `/passenger/booking`                    | faqat kirgan yo'lovchi |
| `/driver/*`                             | faqat haydovchi        |

- Kirmagan foydalanuvchi "Band qilish"ni bossa, `/login?redirectTo=...` ga o'tadi va kirgach (kerak bo'lsa rol tanlagach) o'sha ekranga qaytariladi.
- `redirectTo` faqat `/passenger...` yo'llarini qabul qiladi (open redirect'dan himoya, `src/core/redirect.ts`).
- Yo'naltirish qoidalari `src/core/guards.ts` da (toza funksiyalar), ildiz `app/_layout.tsx` dagi `Gate` ularni qo'llaydi.
- So'rovlar keshi faqat haqiqiy chiqishda tozalanadi (sessiya bor edi, endi yo'q). Kirmagan yo'lovchi ommaviy ekranlarni ko'rganda tozalanmaydi.
- Faol bandi bor yo'lovchi `/passenger` ga kirsa, avtomatik `/passenger/booking` ga o'tkaziladi.
- `/passenger/book/[entryId]` `routeId` query parametrisiz ochilsa, `/passenger` ga qaytariladi: mashina shu yo'nalishning navbat ro'yxatidan topiladi.

## Yo'lovchi ekranlari

### Band qilish (`/passenger/book/[entryId]`)

- Tanlangan mashinaning qisqa kartasi (o'rin, rusumi, rangi, raqami, bo'sh joy, narx).
- O'rindiq soni: `1..min(4, settings'dagi max_seats, bo'sh joy)`.
- Kutish vaqti: `settings` dagi `booking.wait_options_min` bo'yicha chiplar. 1 va 5 daqiqalik variantlar faqat `__DEV__` rejimida "Sinov" belgisi bilan ko'rinadi.
- Jami narx = o'rindiqlar × narx, "To'lov naqd, haydovchiga to'laysiz".
- `idempotency_key` ekran ochilganda bir marta yaratiladi, qayta urinishlarda o'sha ishlatiladi; tugma bosilgach o'chadi.
- Xatolar: `SEATS_UNAVAILABLE` → "Afsus, joy qolmadi" dialogi; `ALREADY_HAS_ACTIVE_BOOKING` → faol band ekraniga; `ENTRY_NOT_BOOKABLE` → "Mashina navbatdan chiqib ketgan".

### Faol band (`/passenger/booking`)

- Katta teskari taymer. Qurilma soatiga ishonilmaydi: serverdan kelgan `seconds_left` bilan sinxronlanadi, keyin lokal sanaladi.
- Mashina, haydovchi ismi, "Qo'ng'iroq", o'rindiqlar, jami narx, navbatdagi o'rin.
- "Bekor qilish" (tasdiqlash dialogi bilan) → `cancel_booking` → `/passenger`.
- Taymer 0 ga yetganda ekran serverdan holatni qayta so'raydi. Faol band realtime hodisalar bilan yangilanadi (zaxira rejimda har 15 soniyada so'raladi).
- `get_active_booking` `null` qaytarsa, `bookings` jadvalidan (RLS: faqat o'ziniki) eng so'nggi band o'qiladi va natija ko'rsatiladi:

| Holat                                                              | Matn                                                                      |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| `expired` (yoki muddati o'tgan, lekin cron hali yopmagan `active`) | Band muddati tugadi, o'rindiq bo'shatildi                                 |
| `seated`                                                           | Yo'lga xayrli bo'lsin!                                                    |
| `cancelled`, sabab `driver_departed` / `driver_left`               | Mashina chiqib ketdi, bandingiz bekor bo'ldi (+ "Boshqa mashina tanlash") |

Eski natija qayta ko'rsatilmasligi uchun u faqat shu ekranda faol band ko'rilgan bo'lsa yoki band 10 daqiqa ichida yopilgan bo'lsa chiqadi.

## Loyiha tuzilmasi

```text
navbat-taksi/
  mobile/     React Native (Expo)
    app/        Expo Router marshrutlari
      (auth)/, (onboarding)/, driver/, passenger/ (index, queue/[routeId], book/[entryId], booking)
    src/
      core/       supabase klienti, auth, guards, redirect, realtime, xatolar, useCountdown, format, notifications, username, pwned, tokens, fonts, themenotifications, username, pwned
      l10n/       barcha matnlar (strings.ts)
      data/       TanStack Query hook'lari va RPC chaqiruvlari (catalog, driver, driverQueue, passenger, queryKeys)
      features/   ekranlar (driver/, passenger/ ...)
      components/ umumiy komponentlar (ConfirmDialog, InfoDialog, LiveDot, Screen, ScreenContainer, Stepper ...)
      types/      database.ts (generatsiya qilinadi), notifications.ts
  supabase/   config.jsonc, migrations/, functions/ (notify), seed.sql
    tests/
      database/   pgTAP testlari (01..10)
      load/       concurrent_booking.ts (Deno)
  docs/       sql-snippets/, staging.md, build.md, test-accounts.md, test-report.md
  scripts/    dev-up.sh, sync-env.sh, deploy-cloud.sh, build-web.sh, build-android.sh, test-all.sh, run-load-test.sh, setup-local-vault.sql, setup-local.md, run-web.sh, run-android.sh
```

## Bulutli Supabase va Android build

Batafsil qo'llanmalar: `docs/staging.md` (bulut) va `docs/build.md` (web va Android). Bu yerda qisqa xulosa.

### Bulutli Supabase

```bash
npx supabase login
npx supabase link --project-ref <ref>
./scripts/deploy-cloud.sh        # db push (so'rab turadi) + Edge Function `notify`
```

Skriptdan keyin qo'lda bajariladigan qadamlar:

1. `supabase/seed.sql` ni Studio → SQL Editor'da bir marta ishga tushirish (idempotent; yo'nalishlarsiz yo'lovchi ekrani bo'sh).
2. Authentication → Providers: **Email yoqilgan, "Confirm email" o'chirilgan**; Phone o'chiq.
3. Realtime → Settings: **Allow public access** yoqilgan (kirmagan yo'lovchi uchun ochiq `route:*` kanallari).
4. Ixtiyoriy: `NOTIFY_WEBHOOK_SECRET` va Vault sirlari (`notify_url`, `notify_webhook_secret`). Sirni har muhit uchun YANGI yarating.

Muhim:

- Bulutga `supabase config push` qilmang: `config.jsonc` dagi eski `sms`/`twilio`/`test_otp` bo'limi bulutga keraksiz sozlama yozadi. Auth faqat Dashboard'da sozlanadi.
- Hosted Supabase `@navbattaxi.uz` kabi soxta email domenini rad etsa, `USERNAME_DOMAIN` ni (`src/core/username.ts`) almashtiring.
- Production oldidan: `update public.settings set value = '[15, 30, 60]'::jsonb where key = 'booking.wait_options_min';`

### Android APK (EAS Build)

```bash
cd mobile
npx expo install --fix                 # paket versiyalarini SDK 58 ga moslash
npx expo-doctor                        # 20/20 bo'lishi kerak
npx eas-cli@latest login
npx eas-cli@latest env:create preview --name EXPO_PUBLIC_SUPABASE_URL --value "https://<ref>.supabase.co" --visibility plaintext
npx eas-cli@latest env:create preview --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "sb_publishable_..." --visibility plaintext
npx eas-cli@latest env:create preview --name EXPO_PUBLIC_SHOW_TEST_WAITS --value 1 --visibility plaintext
npx eas-cli@latest build -p android --profile preview
```

- EAS build `mobile/.env*.local` fayllarini ko'rmaydi (`.gitignore`): `EXPO_PUBLIC_*` qiymatlari faqat EAS muhitidan (`preview`) olinadi. O'zgaruvchilarni build'dan KEYIN qo'shsangiz, qayta build kerak.
- `supabase.ts` env yo'q bo'lsa ilova yuklanishida xato tashlaydi: bu belgi ilovaning ochilmasligi yoki splash'da qotishi.
- Release APK faqat `https` bilan ishlaydi; lokal `http://192.168...` Supabase faqat Expo Go / development build'da.
- Xatoni ko'rish: `adb logcat *:E | grep -i -E "ReactNativeJS|FATAL"`.

## Realtime

Navbat va band o'zgarishlari Supabase Realtime **Broadcast** orqali bir zumda yetkaziladi. Signal faqat "o'zgardi" deydi, ma'lumotni mijoz RPC'dan qayta so'rab oladi (payload'da maxfiy ma'lumot yo'q).

| Kanal              | Turi  | Hodisa                                                      | Kim tinglaydi           |
| ------------------ | ----- | ----------------------------------------------------------- | ----------------------- |
| `route:<route_id>` | ochiq | `queue_changed`                                             | hamma (anon ham)        |
| `user:<user_id>`   | yopiq | `notifications.type` (`booking.new`, `booking.seated`, ...) | faqat shu foydalanuvchi |

- DB trigger'lari (migratsiya `realtime_broadcast`):
  - `private.broadcast_queue_changed()`: `queue_entries` (INSERT; `status`, `seats_total`, `seats_occupied`, `fare` o'zgarsa) va `bookings` (INSERT; `status` yoki `seats` o'zgarsa) dan keyin `realtime.send(...)`. Payload: `{route_id, changed_at}`.
  - `private.broadcast_user_event()`: `notifications` INSERT'idan keyin yopiq `user:` kanaliga yuboradi.
  - `realtime.messages` siyosati: foydalanuvchi faqat o'z `user:<uid>` mavzusini tinglay oladi; mijoz yopiq kanalga yoza olmaydi.
  - `realtime.send` chaqiruvi `exception when others` ichida: broadcast ishlamasa ham asosiy amallar (band qilish, "Keldi" va h.k.) buzilmaydi, faqat `warning` yoziladi.
- Mijoz (`src/core/realtime.ts`):
  - `useRouteQueueRealtime(routeId)`: ochiq kanal, navbat query'sini yangilaydi.
  - `useUserEvents(userId)`: yopiq kanal, faol band va haydovchi navbatini yangilaydi.
  - `useRealtimeResume()`: ilova (Android) yoki tab (web) oldinga qaytganda kanallarni qayta ulaydi va jonli query'larni yangilaydi.
  - Kanal reyestri: bitta mavzuga bitta kanal (hisoblagich bilan), oxirgi tinglovchi ketgach 500 ms dan keyin yopiladi. Bu React Strict Mode'dan va kanal oqishidan himoya qiladi.
  - Signallar birlashtiriladi: birinchisi darhol, 1 soniya ichidagi keyingilari bitta qo'shimcha so'rovga.
- Zaxira rejim: kanal `SUBSCRIBED` bo'lmasa yoki 30 soniya signal kelmasa, har 15 soniyada polling yoqiladi; ulanish tiklanganda ulanishdan keyin bir marta yangilanadi va polling o'chadi.
- `LiveDot` komponenti: yashil nuqta = realtime ulangan, kulrang = zaxira rejim. Navbat ro'yxati, haydovchi navbati va faol band ekranlarida ko'rinadi.
- Ochiq `route:*` kanallari anon uchun ishlashi uchun Realtime'da "Allow public access" yoqilgan bo'lishi kerak (lokalda default yoqilgan, hosted'da Dashboard → Realtime → Settings).

## Bildirishnomalar (outbox)

Har bir hodisa (`booking.new`, `booking.cancelled`, `booking.expired`, `booking.expired_driver`, `booking.seated`) `notifications` jadvaliga yoziladi. Jadval "outbox" vazifasini bajaradi: yetkazish alohida jarayon.

```text
notifications INSERT
  -> trigger private.dispatch_notification()
  -> pg_net (net.http_post) + Vault sirlari
  -> Edge Function `notify` (x-webhook-secret tekshiriladi)
  -> status = 'sent', sent_at = now(), attempts += 1   (xatoda 'failed')
```

- Edge Function `supabase/functions/notify/index.ts`: yozuvni `attempts` bo'yicha "egallaydi" (trigger va cron bir vaqtda chaqirsa ham xabar bir marta yuboriladi), hozircha faqat `console.log`. Push ulanadigan joy `TODO: push` bilan belgilangan.
- Sirlar migratsiyada yo'q. `notify_url` va `notify_webhook_secret` Vault'da saqlanadi; topilmasa trigger jim o'tadi va xabar `pending` qoladi.
- `pg_cron` vazifasi `retry_notifications` (har daqiqa): `pending`, 1 daqiqadan eski, `attempts < 5` yozuvlarni qayta yuboradi. `failed` yozuvlar qayta yuborilmaydi.
- Lokal sozlash: `scripts/setup-local.md` (sir yaratish, Vault, `npx supabase functions serve notify --env-file supabase/functions/.env --no-verify-jwt`). `npx supabase db reset` Vault'ni tozalaydi, sirlarni qayta kiriting.
- Ilovada: `src/core/notifications.tsx` dagi `NotificationHost` yopiq `user:<id>` kanalidan hodisani oladi va ekran tepasida o'zbekcha matn bilan bittadan ko'rsatadi. Matnlar `strings.ts` (`notifications`), turlar `src/types/notifications.ts` da.
- Ilova yopiq paytda kelgan xabarlar ko'rsatilmaydi (ro'yxat va push keyingi qismlarda).

## Yo'lovchi RPC'lari

| Funksiya                                                    | Kim chaqiradi        | Vazifasi                                                                                                                                                                                      |
| ----------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_route_queue(route_id)`                                 | anon + authenticated | Yo'nalish bo'yicha faol navbat: o'rin, mashina, haydovchi, o'rindiqlar (jami / o'tirgan / band / bo'sh), narx, holat (`waiting` / `boarding` / `full`). Haydovchi telefoni faqat kirganlarga. |
| `book_seat(entry_id, seats, wait_minutes, idempotency_key)` | yo'lovchi            | O'rindiq band qiladi. Takror so'rov (bir xil `idempotency_key`) avvalgi natijani qaytaradi.                                                                                                   |
| `get_active_booking()`                                      | yo'lovchi            | Faol va muddati o'tmagan band yoki `null`.                                                                                                                                                    |
| `cancel_booking(booking_id)`                                | yo'lovchi            | O'z faol bandini bekor qiladi; haydovchiga xabar yuboriladi.                                                                                                                                  |

Bo'sh o'rindiq = jami − o'tirgan − (faol va muddati o'tmagan bandlar). Muddati o'tgan band cron kechiksa ham hisobga olinmaydi.

## Sinov uchun SQL

Qo'lda sinash uchun `docs/sql-snippets/` dagi skriptlar ishlatiladi (faqat lokal baza uchun, RLS va RPC'larni chetlab o'tadi):

- `insert-booking.sql` — sinov yo'lovchisi va band yaratadi. `v_driver_phone` ni haydovchi telefoni bilan almashtiring, har safar `v_idx` ni (1..9) o'zgartiring.
- `expire-booking-now.sql` — faol band muddatini o'tmishga suradi (muddati tugash stsenariysini sinash uchun).
- `approve-driver.sql` — haydovchini qo'lda tasdiqlash (`driver.auto_approve = false` bo'lganda).
- `cron_status.sql` — `pg_cron` vazifasi (`expire_bookings`) holati va oxirgi ishga tushishlar (`cron.job`, `cron.job_run_details`).

Supabase Studio → SQL Editor'da ishga tushiring. Muddati tugashini tez sinash uchun band yaratishda 1 yoki 5 daqiqalik kutishni (faqat `__DEV__` da ko'rinadi) tanlang.

## Prototipda yo'q

Admin/dispetcher paneli, to'lov, reyting, chat, xarita, FCM push, pauza, GPS heartbeat, jarimalar, hodisalar, audit jurnali, tushish bekatlari, iOS, ruscha til.

Haydovchini admin tasdiqlashi o'rniga `settings` dagi `driver.auto_approve = true` bo'lsa, haydovchi darhol `approved` bo'ladi.

## Rivojlanish yo'l xaritasi

1. Ishlab chiqish muhitini tayyorlash.
2. Loyiha arxitekturasini shakllantirish.
3. Navigatsiyani amalga oshirish.
4. UI komponentlari.
5. Supabase'ni sozlash.
6. Autentifikatsiya.
7. Haydovchi funksiyalari.
8. Yo'lovchi funksiyalari.
9. Navbat va band mantig'i.
10. Realtime yangilanishlar.
11. Testlash.
12. Android va Web build'larni tayyorlash.

## Rivojlanish jurnali

### Dastlabki rejalashtirish

- Ilova g'oyasi, yo'lovchi va haydovchi rollari aniqlandi.
- React Native + Expo va Supabase tanlandi.
- Android va Web platformalari rejalashtirildi.

### 1–10-qismlar

- Ma'lumotlar modeli, RPC funksiyalari va RLS siyosatlari.
- Telefon orqali ro'yxatdan o'tish va rol tanlash.
- Haydovchining navbatga yozilish ekrani (yo'nalish, mashina, o'rindiq, narx).

### 11-qism: haydovchi navbat ekrani

- `DriverQueueScreen`: yo'nalish va navbat o'rni, oldingi/keyingi mashina.
- O'rindiqlar kartasi (Jami / O'tirgan / Band / Bo'sh), "+1 o'tirdi" va "−1" tugmalari.
- Band qilganlar ro'yxati: ism, telefon, o'rindiq soni, teskari taymer (`useCountdown`), "Keldi" va "Qo'ng'iroq".
- "Yo'lga chiqdim" (kelmagan yo'lovchi bo'lsa tasdiqlash dialogi, `force` bilan), "Navbatdan chiqish" va "Yangilash".
- `ConfirmDialog` (Paper Dialog): web'da ishlamaydigan `Alert.alert` o'rniga.
- `get_driver_queue` kengaytirildi (migratsiya: `get_driver_queue_details`): shahar, yo'nalish nomi, oldingi/keyingi mashina, yo'lovchi ismi va telefoni.
- `docs/sql-snippets/insert-booking.sql` yangi ekranga moslandi.
- Realtime keyingi qismlarda qo'shiladi.

### 12-qism: yo'lovchi RPC'lari (backend)

- Migratsiya `passenger_rpc`: `get_route_queue`, `book_seat`, `get_active_booking`, `cancel_booking` va ichki yordamchi `private.booking_json`.
- `get_route_queue` ochiq (anon + authenticated); haydovchi telefoni faqat kirgan foydalanuvchiga beriladi.
- `book_seat`: rol tekshiruvi, idempotentlik, navbat yozuvini `FOR UPDATE` bilan bloklash, o'rindiq soni va kutish vaqtini `settings` bo'yicha tekshirish, muddati o'tgan eski bandni yopish, haydovchiga `booking.new` xabari.
- `cancel_booking`: avval navbat yozuvi, keyin band bloklanadi; haydovchiga `booking.cancelled` xabari.
- `supabase/tests/database/06_book_seat.test.sql`: 21 ta pgTAP testi.
- `05_driver_seats.test.sql` hozirgi `get_driver_queue` javob shakliga moslandi.
- Barcha DB testlari o'tadi: `npx supabase test db` (7 fayl, 123 test).

### 13-qism: yo'lovchi ekranlari (yo'nalish tanlash va navbat ro'yxati)

- `src/data/passenger.ts`: `getRouteQueue`, `getActiveBooking`, `bookSeat`, `cancelBooking` va hook'lar `useRouteQueue` (har 15 soniyada qayta so'raydi), `useActiveBooking`.
- `src/data/catalog.ts`: navbat sarlavhasi uchun `useRouteInfo`; `queryKeys.ts` kengaytirildi.
- `app/passenger/index.tsx`: shahar → vokzal → yo'nalish tanlash; bittadan bo'lsa avtomatik tanlanadi, oxirgi tanlov AsyncStorage'da saqlanadi. Faol band bo'lsa `/passenger/booking` ga yo'naltiriladi.
- `app/passenger/queue/[routeId].tsx`: navbat ro'yxati, "Yangilandi: X soniya oldin", pull-to-refresh, bo'sh holat. `QueueCard`: tartib raqami, mashina, "Bo'sh: 3 / 6", narx, holat belgisi, "Qo'ng'iroq" va "Band qilish".
- Kirmasdan ko'rish: `/passenger` va `/passenger/queue/*` ommaviy. `guards.ts` kengaytirildi, yangi `src/core/redirect.ts`; login sahifasi `redirectTo` ni qabul qiladi.
- `app/_layout.tsx`: so'rovlar keshi endi faqat haqiqiy chiqishda tozalanadi.

### 14-qism: band qilish va faol band ekranlari

- `app/passenger/book/[entryId].tsx`: o'rindiq soni (Stepper), kutish vaqti chiplari (`settings` dan; 1 va 5 daqiqa faqat `__DEV__` da "Sinov" belgisi bilan), jami narx, bir marta yaratiladigan `idempotency_key`, xatolar uchun dialoglar (`InfoDialog`).
- `app/passenger/booking.tsx`: serverdan kelgan `seconds_left` bilan sinxronlangan teskari taymer, mashina va haydovchi ma'lumoti, "Qo'ng'iroq", "Bekor qilish" (`ConfirmDialog`), taymer 0 ga yetganda serverdan qayta so'rash, faol band bor ekan har 7 soniyada so'rash.
- Band tugagach `bookings` jadvalidan eng so'nggi band o'qilib, natija ko'rsatiladi (muddati tugadi / yo'lga xayrli bo'lsin / mashina chiqib ketdi + "Boshqa mashina tanlash").
- `src/data/passenger.ts`: `getLatestBooking`, `useLatestBooking`, `useBookingSettings`; `queryKeys.ts` va `strings.ts` kengaytirildi.
- Yangi komponent `src/components/InfoDialog.tsx` (bitta tugmali xabar oynasi).
- `[routeId].tsx` dagi "Band qilish" endi `?routeId=...` ni ham uzatadi.
- Ma'lum cheklov: cron hali yo'q, shuning uchun muddati o'tgan band bazada `active` bo'lib qoladi (mijoz uni "muddati tugadi" deb hisoblaydi). Cron va realtime keyingi qismlarda.

### 15-qism: bandning avtomatik bekor qilinishi (DB)

- Migratsiya `expire_bookings`: `pg_cron` kengaytmasi (`pg_catalog` sxemasiga) va `private.expire_bookings() returns int`.
- Funksiya muddati o'tgan faol bandlarni (`status = 'active'` va `expires_at <= now()`) `FOR UPDATE SKIP LOCKED` bilan tanlab, `status = 'expired'` va `closed_at = now()` qiladi. Yo'lovchiga `booking.expired` (`booking_id`), haydovchiga `booking.expired_driver` (`booking_id`, `seats`) xabari yoziladi. Yopilgan bandlar soni qaytariladi.
- Idempotent: yopilgan band qayta tanlanmaydi, shuning uchun ikkinchi chaqiruvda hech narsa o'zgarmaydi va xabar ikki marta yozilmaydi.
- Qulf tartibi buzilmaydi: faqat `bookings` qulflanadi va `skip locked` hech narsani kutmaydi, shuning uchun RPC'lar ("Keldi", bekor qilish) bilan deadlock bo'lmaydi.
- Cron vazifasi `expire_bookings` har 30 soniyada ishlaydi (`'30 seconds'`). Agar mavjud `pg_cron` versiyasi soniyali jadvalni qabul qilmasa, migratsiya avtomatik har daqiqaga (`* * * * *`) tushadi.
- Hisob taymerga bog'liq emas: `private.seats_free()` `expires_at > now()` bo'yicha hisoblaydi, shuning uchun cron kechiksa ham muddati o'tgan band joyni band qilib turmaydi. Cron faqat holat va xabarlar uchun.
- `supabase/tests/database/07_expire_bookings.test.sql`: 14 ta pgTAP testi (cron'dan oldin ham joy bo'shligi, `expired` holati va ikkala xabar, `seated` / `cancelled` / muddati bor bandlarga tegilmasligi, idempotentlik, `authenticated` chaqira olmasligi, cron vazifasi mavjudligi).
- `docs/sql-snippets/cron_status.sql`: cron holatini ko'rish.
- `public` sxema o'zgarmagani uchun `npm run gen:types` kerak emas.
- Ma'lum cheklov: muddati o'tgan band bazada 30 soniyagacha (zaxira variantda 60 soniyagacha) `active` bo'lib qolishi mumkin; bu hisobga ta'sir qilmaydi. `cron.job_run_details` jadvali tozalanmaydi (production uchun alohida vazifa kerak). Xabarlar faqat `notifications` ga yoziladi, yuborilmaydi.

### 16-qism: Realtime (navbat va band o'zgarishlarini bir zumda yetkazish)

- Migratsiya `realtime_broadcast`: `private.broadcast_queue_changed()` (ochiq `route:<route_id>` kanali, `queue_changed`), `private.broadcast_user_event()` (yopiq `user:<user_id>` kanali) va `realtime.messages` uchun siyosat (foydalanuvchi faqat o'z mavzusini tinglaydi).
- `realtime.send` xatosi asosiy amalni buzmaydi (`exception when others` → `warning`).
- `src/core/realtime.ts`: kanal reyestri (bitta mavzuga bitta kanal, kechiktirib yopish), `useRouteQueueRealtime`, `useUserEvents`, `useRealtimeResume`; signallarni birlashtirish; zaxira polling (kanal uzilsa yoki 30 soniya signal bo'lmasa, har 15 soniyada).
- `src/components/LiveDot.tsx`: yashil = jonli, kulrang = zaxira rejim. Yo'lovchi navbat ro'yxati, faol band va haydovchi navbat ekraniga ulandi; `[entryId].tsx` ham navbatni jonli kuzatadi.
- Eski `refetchInterval`'lar (`useRouteQueue` 15 s, `useActiveBooking` 7 s) olib tashlandi, polling endi `realtime.ts` ichida.
- `app/_layout.tsx`: `RealtimeResume` (AppState / `visibilitychange` va `focus` da qayta ulanish va yangilash).
- `public` sxema o'zgarmagani uchun `npm run gen:types` kerak emas.
- Ma'lum cheklovlar: ko'p qatorli o'zgarishda (`expire_bookings`, `driver_depart`) har qator uchun alohida signal ketadi (mijozda birlashtiriladi); `LiveDot` faqat kanal holatiga qaraydi; push-xabarlar hali yo'q, `notifications` faqat realtime orqali yetkaziladi.

### 17-qism: bildirishnomalar outbox'i va ilova ichidagi xabarlar

- Migratsiya `notify_outbox`: `pg_net`, `private.send_notification()`, trigger `trg_notifications_dispatch` (INSERT'dan keyin), `private.retry_notifications()` va `pg_cron` vazifasi `retry_notifications` (har daqiqa). Sirlar Vault'dan o'qiladi.
- Edge Function `notify` (stub): `x-webhook-secret` tekshiruvi, yozuvni egallash, jurnalga yozish, `sent` / `failed`. `config.jsonc` da `functions.notify.verify_jwt = false`.
- `scripts/setup-local-vault.sql`, `scripts/setup-local.md`, `supabase/functions/.env.example`: lokal sozlash.
- Ilova: `NotificationHost` (`_layout.tsx` da), `subscribeUserEvents` (`realtime.ts`), `src/types/notifications.ts` (turlar va payload'lar), `strings.notifications`.
- `public` sxema o'zgarmadi (faqat ustun izohlari), `npm run gen:types` kerak emas.
- Ma'lum cheklovlar: `failed` yozuvlar qayta yuborilmaydi; ilova yopiq bo'lsa xabar ko'rinmaydi; push hali yo'q. Lokal Docker'da `host.docker.internal` ishlamasa, `notify_url` ga LAN IP yoziladi.

### 18-qism: avtomatik testlar va parallel band qilish sinovi

- Yangi pgTAP testlari: `08_full_flow` (haydovchi -> 2 yo'lovchi -> "Keldi" -> o'rindiq hisobi), `09_seat_guard_and_leave` ("+1" band joyni olmaydi, `driver_leave_queue` bandlarni bekor qiladi), `10_rls_regression` (RLS detektori va ruxsatlar). Jami: 11 fayl, 184 test, hammasi o'tadi.
- Topilgan va tuzatilgan xato: `book_seat` da bir xil `idempotency_key` bilan parallel chaqiruvlar oxirgi bo'sh joyda `SEATS_UNAVAILABLE` berardi. Migratsiya `book_seat_idempotency_recheck`: qulfdan keyin idempotentlik qayta tekshiriladi.
- `supabase/tests/load/concurrent_booking.ts` (Deno): 50 yo'lovchi bir vaqtda 1 ta joyga, 10 ta parallel bir xil kalit. `scripts/run-load-test.sh` kalitlarni `supabase status` dan oladi.
- Ilova testlari (jest-expo + Testing Library): `errors`, `format`, `useCountdown`, `guards`, `redirect`, `ConfirmDialog`, `FareField`, `SeatStepper`. Jest `moduleNameMapper` tuzatildi, `typecheck` va `test` skriptlari qo'shildi, `useCountdown` muddat yo'q holatda `onExpire` ni chaqirmaydigan qilindi, `guards.ts` da `import type`.
- `scripts/test-all.sh`: pgTAP, Deno, typecheck, lint va jest bitta buyruqda.
- Expo SDK 58.1 ga yangilandi (`expo install --fix`), `mobile/.npmrc`: `legacy-peer-deps=true`.
- Ma'lum cheklovlar: Deno yuk testi va jest/lint ba'zi Windows muhitlarida native modul (`unrs-resolver`) sababli hali ishga tushmagan; ilova testlari natijalari `docs/test-report.md` da to'ldirilishi kerak.

### 19-qism: username + parol bilan ro'yxatdan o'tish va kirish

- Telefon + SMS OTP o'rniga username + parol. Username ichki email'ga aylantiriladi (`username@navbattaxi.uz`), email tasdiqlash talab qilinmaydi.
- Migratsiya `username_auth`: `profiles.username` (unikal, `^[a-z0-9_]{3,20}$`), `private.handle_new_user()` username'ni metadata'dan oladi.
- `app/(auth)/register.tsx`: username, parol, "Parolni tasdiqlang"; mosligi faqat "Ro'yxatdan o'tish" bosilganda tekshiriladi. `app/(auth)/login.tsx`: username + parol.
- `src/core/username.ts` (+ test), `src/core/pwned.ts` (+ test): sizib chiqqan parollarni Have I Been Pwned orqali rad etish (k-anonymity, xato bo'lsa o'tkazib yuboriladi).
- `strings.ts` va `errors.ts` kengaytirildi: `USERNAME_TAKEN`, `INVALID_CREDENTIALS`, `WEAK_PASSWORD`.
- `npm run gen:types` kerak (yangi ustun).
- Ma'lum cheklovlar: `profiles.phone` bo'sh, shuning uchun telefon va "Qo'ng'iroq" tugmalari ko'rinmaydi; parolni tiklash yo'q; `otp.tsx` va eski telefon kodi hali o'chirilmagan; `docs/demo-script.md` va `docs/test-accounts.md` yangilanmagan.

### 20-qism: bulutli Supabase va Android build

- `scripts/deploy-cloud.sh`: bog'langan bulutli loyihaga `db push` (tasdiqlash bilan, avval `--dry-run`) va Edge Function `notify` ni yuboradi.
- `docs/staging.md` Auth bo'limi username + parol oqimiga moslandi (Email yoqilgan, "Confirm email" o'chiq, Phone o'chiq).
- `mobile/app.json`: keraksiz `RECORD_AUDIO` ruxsati olib tashlandi, `android.versionCode` qo'shildi (`appVersionSource: local`), `expo-image-picker` da kamera va mikrofon so'ralmaydi.
- `mobile/app/(onboarding)/role.tsx`: `RoleCard` ichidagi adashib qo'yilgan `KeyboardAvoidingView` o'rniga oddiy `View` (matn kartada to'g'ri chiqadi).
- `npx expo install --fix`: Expo SDK 58 paket versiyalari moslandi (`expo-doctor` ogohlantirishlari).
- Yangi migratsiya yo'q, `npm run gen:types` kerak emas.
- Ma'lum cheklovlar: EAS preview APK telefonda ishga tushmayapti; birinchi gumon: build'da `EXPO_PUBLIC_*` env yo'qligi (`env:list preview` bilan tekshiriladi), keyin `adb logcat`. `docs/demo-script.md` va `docs/test-accounts.md` hali telefon + OTP oqimiga yozilgan.

### 21-qism: dizayn asoslari (Figma tokenlari)

- Figma faylidagi "NavbatTaxi · 01 Asoslar" o'zgaruvchilari kodga o'tkazildi: ranglar, oraliq (8 px qadam), radius, soyalar va matn uslublari.
- `src/core/tokens.ts`: barcha tokenlar bitta joyda. `src/core/theme.ts`: Paper (Material 3) temasi shu tokenlardan quriladi, matn variantlari Figma uslublariga bog'langan.
- `src/core/fonts.ts` va `app/_layout.tsx`: Inter shrifti (400, 500, 600, 700) ilova ochilishida yuklanadi. Yuklanmasa, ilova tizim shrifti bilan ochiladi.
- `docs/design-tokens.md`: tokenlar jadvali va Paper variantlari xaritasi.
- Yangi paket: `@expo-google-fonts/inter`. Baza o'zgarmadi, `npm run gen:types` kerak emas.
- Ma'lum cheklovlar: tugma balandligi Figma'da 48 px, loyiha qoidasi bo'yicha 52 px qoldirildi. Komponent o'lchamlari (tugma, maydon, chip, karta, dialog) va `LiveDot` ranglari hali tokenlarga o'tkazilmagan.