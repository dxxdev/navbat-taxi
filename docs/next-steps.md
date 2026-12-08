# Prototipdan keyin

README'dagi "Prototipda yo'q" ro'yxati va texnik qoldiqlar. Har bir bosqich oldingisiga tayanadi.

## Tavsiya etilgan tartib

### 1. Admin paneli
**Nega birinchi:** haydovchini qo'lda tasdiqlash (`approve-driver.sql`), bloklash va mashinalarni nazorat qilish hozir faqat SQL orqali. Keyingi hamma narsa (jarima, reyting) admin vositasiz boshqarilmaydi.
- DB: `profiles.role = 'admin'` (CHECK allaqachon bor), `private.is_admin()` bor; admin RPC'lar (haydovchini tasdiqlash/bloklash, navbatdan olib tashlash `status = 'removed'`, `cancel_reason = 'admin'`), `audit_log` jadvali.
- Mijoz: alohida web ilova yoki shu ilovada `admin` bo'limi (web-first).
- `driver.auto_approve` ni production'da `false` qilish.

### 2. Pauza, heartbeat va GPS
**Nega ikkinchi:** navbat sifati: yo'qolib qolgan haydovchi navbatni to'sib turadi.
- DB: `queue_entries.status` da `paused` / `away` allaqachon bor; heartbeat jadvali yoki ustuni, `private` cron: heartbeat uzilsa `away`, uzoq uzilsa `removed`.
- `queue.geofence_enabled = true` + `expo-location` bilan `p_lat/p_lng` yuborish (`driver_join_queue` buni qo'llaydi).
- Xavf: Android fon rejimidagi cheklovlar, batareya; ruxsatlar matni (`app.json` plugin'lari).

### 3. Push-xabarlar (Expo Push yoki FCM)
**Nega uchinchi:** ilova yopiq bo'lsa band/muddat xabarlari ko'rinmaydi. Outbox va Edge Function tayyor, faqat yetkazish nuqtasi (`deliver()`, `TODO: push`) qoldi.
- DB: `push_tokens` jadvali (RLS: faqat o'ziniki), token ro'yxatdan o'tkazish RPC'si.
- `notify` ichida `n.user_id` bo'yicha tokenlar → provayder; xato bo'lsa `failed`; `failed` uchun qayta urinish siyosati.
- Mijoz: `expo-notifications`, ruxsat so'rash, tokenni yuborish; matnlar `strings.notifications` bilan bir xil.

### 4. Reyting va jarimalar
**Nega to'rtinchi:** kelmaydigan yo'lovchi (`expired`) va chiqib ketadigan haydovchi (`driver_left`) statistikasi endi to'planadi; admin paneli va hodisalar kerak.
- DB: `ratings`, `penalties`; `get_route_queue` dagi `driver.rating` (hozir `null`).
- Qoidalar avval biznes bilan kelishiladi (nechta kelmagandan keyin cheklov, apellyatsiya).

### 5. Onlayn to'lov
**Nega oxirgi:** eng murakkab va xavfli (bank/provayder, qaytarish, soliq). Hozir "To'lov naqd".
- Provayder tanlash (Payme / Click / Uzum va h.k.), `bookings` ga to'lov holati, webhook Edge Function, bekor qilish/qaytarish oqimi.
- Oldin: reyting/jarimalar va admin paneli tayyor bo'lishi kerak (nizolar uchun).

## Boshqa qolgan imkoniyatlar (keyinroq)

Dispetcher roli, chat, xarita (`stations.location` allaqachon bor), hodisalar, audit jurnali (admin bilan birga boshlanadi), tushish bekatlari, iOS, ruscha til (`strings.ts` allaqachon bitta joyda).

## Texnik qarz (parallel)

- `cron.job_run_details` ni tozalash vazifasi.
- `failed` bildirishnomalarni qayta yuborish siyosati.
- Production konfig: `auth.rate_limit.sign_in_sign_ups` (testlar uchun 1000 qilingan, production'ga ko'chirmang), haqiqiy SMS provayder, `booking.wait_options_min` dan 1 va 5 ni olib tashlash.
- `book_seat` va OTP yuborish uchun suiiste'mol cheklovlari (rate limit, captcha).
- Xatolarni kuzatish (Sentry) va zaxira nusxa (backup) siyosati.
- Do'kon uchun: maxfiylik siyosati, ikonka/splash, Play Store (`production` profili `app-bundle`).
- README holat ro'yxatidagi "Android build" va "Web deploy" bandlarini demo muvaffaqiyatli o'tgach belgilash.