# Demo stsenariy (10 daqiqa)

Ikki haydovchi, ikki yo'lovchi, bitta yo'nalish (Toshkent → Samarqand). Hammasi sinov raqamlari bilan, SMS yuborilmaydi, kod: **123456**.

## Raqamlar

| Kim | Ilovada yoziladigan raqam | Ism (rol ekranida) | Qo'shimcha ma'lumot |
|---|---|---|---|
| H1 (haydovchi 1) | `91 100 00 01` | Haydovchi Bir | guvohnoma `AA1234567`, Cobalt, Oq, `01A111AA`, 4 o'rin, narx 140 000 |
| H2 (haydovchi 2) | `91 100 00 02` | Haydovchi Ikki | guvohnoma `AA7654321`, Nexia, Qora, `01B222BB`, 4 o'rin, narx 120 000 |
| Y1 (yo'lovchi 1) | `91 100 00 03` | Yo'lovchi Bir | — |
| Y2 (yo'lovchi 2) | `91 100 00 04` | Yo'lovchi Ikki | — |

(To'liq ko'rinishi: `998911000001` ... `998911000004`.)

## Oynalar

| Oyna | Qurilma | Kim |
|---|---|---|
| **A** | Android telefon yoki emulyator (Expo Go / development build) | H1 |
| **B** | Chrome, oddiy oyna (`http://localhost:8081`) | avval kirmagan yo'lovchi, keyin Y1, keyin Y2 |
| **C** | Chrome, **inkognito** oyna | H2 |
| (D) | Chrome, Studio `http://127.0.0.1:54323` | tekshirish uchun |

Web'da sessiya brauzer xotirasida (localStorage) turadi, shuning uchun bir xil brauzer profilidagi ikki oyna bitta hisobda bo'ladi. C oynasi albatta inkognito yoki boshqa profil bo'lsin. Android yo'q bo'lsa, A o'rniga uchinchi Chrome profilidan foydalaning.

## Tayyorgarlik (demo'dan 15 daqiqa oldin)

1. `supabase/config.jsonc` da 4 ta demo raqam bor (`docs/test-accounts.md`).
2. Supabase'ni qayta ishga tushiring (config o'zgargani uchun) va bazani toza qiling:
   ```bash
   npx supabase stop --no-backup
   ./scripts/dev-up.sh
   ```
3. Cron ishlayotganini tekshiring: Studio → SQL Editor → `docs/sql-snippets/cron_status.sql` (1-so'rov: `expire_bookings`, `active = true`).
4. Ilovani ishga tushiring: `cd mobile && npx expo start -c`, so'ng `w` (web). Haqiqiy telefon uchun `mobile/.env.local` ga LAN IP yozing (`docs/build.md`).
5. Har bir haydovchi uchun 2 tadan (guvohnoma va mashina) kichik rasm tayyorlang: JPG/PNG/WEBP, 5 MB dan kichik. Telefonda galereyaga qo'shib qo'ying.
6. `driver.auto_approve = true` ekanini tekshiring:
   ```sql
   select value from public.settings where key = 'driver.auto_approve';
   ```

## Vaqt jadvali (taxminiy)

| Vaqt | Qadam |
|---|---|
| 0:00 | 1. Ikki haydovchi navbatga yoziladi |
| 3:00 | 2. Yo'lovchi kirmasdan navbatni ko'radi |
| 3:30 | 3. Y1 1 daqiqaga band qiladi |
| 4:45 | 4. H1 bandni ko'radi |
| 5:15 | 5. Y1 kelmaydi, band avtomatik bekor |
| 7:00 | 6. Y2 band qiladi, H1 "Keldi" bosadi |
| 9:00 | 7. H1 "Yo'lga chiqdim", navbat siljiydi |

---

## 1. Ikki haydovchi ro'yxatdan o'tadi va navbatga yoziladi

**H1: oyna A**
1. Raqam maydoniga `91 100 00 01` → "Kod yuborish" → `123456` (6-raqamda o'zi tasdiqlaydi).
2. Rol ekrani: ism `Haydovchi Bir`, "Men haydovchiman" → "Davom etish" → dialogda "Tasdiqlash".
3. Haydovchi ma'lumotlari: guvohnoma raqami, guvohnoma rasmi, rusum `Cobalt`, rang `Oq`, davlat raqami `01A111AA`, o'rindiqlar 4, mashina rasmi → "Yuborish".
4. "Navbatga yozilish": "Toshkent → Samarqand" kartasini tanlang (narx avtomatik 140 000), o'rindiq 4 → "Navbatga yozilish".

**H2: oyna C** (inkognito): xuddi shunday, raqam `91 100 00 02`, ism `Haydovchi Ikki`, `Nexia`, `Qora`, `01B222BB`, narx 120 000.

**Kutilgan natija**
- Ro'yxatdan o'tgach "Tasdiq kutilmoqda" chiqmasdan to'g'ridan-to'g'ri "Navbatga yozilish" ochiladi.
- H1 navbat ekrani: "Toshkent -> Samarqand", "Sizning o'rningiz: 1-o'rin (jami 1 ta mashina)", yashil "Jonli" nuqta.
- H2 yozilgach: H2 da "2-o'rin (jami 2 ta mashina)", "Oldingi: 1-o'rin · Cobalt · 01A111AA". H1 da "Keyingi: 2-o'rin · Nexia · 01B222BB" (realtime bilan o'zi yangilanadi).

**Muammo bo'lsa**
- "SMS yuborib bo'lmadi": raqam `test_otp` da yo'q yoki Supabase qayta ishga tushirilmagan.
- "Kod noto'g'ri": kod `123456`; 5 soniyalik `max_frequency` ichida qayta so'ramang.
- "Tasdiq kutilmoqda" chiqdi: `driver.auto_approve` false; `docs/sql-snippets/approve-driver.sql` (raqamni almashtiring).
- Rasm yuklanmadi: format JPG/PNG/WEBP va ≤ 5 MB; Studio → Storage → `driver-documents` bor-yo'qligi.
- "Bu davlat raqami allaqachon ro'yxatdan o'tgan": avvalgi sinovdan qolgan; `npx supabase db reset`.
- Yashil nuqta o'rniga kulrang "Zaxira rejim": Realtime konteyneri; ilova baribir 15 soniyada yangilanadi.

## 2. Yo'lovchi kirmasdan navbatni ko'radi

**Oyna B** (hali kirilmagan):
1. `http://localhost:8081/passenger` ni oching. Shahar va vokzal avtomatik tanlanadi (bittadan).
2. "Samarqand" kartasini bosing.

**Kutilgan natija**
- Navbat ro'yxati: 1-o'rin Cobalt (bo'sh 4/4, 140 000 so'm), 2-o'rin Nexia (120 000 so'm). Holat belgisi "Kutmoqda".
- "Qo'ng'iroq" tugmasi **yo'q** (telefon faqat kirganlarga), "Band qilish" bor.
- Yuqorida "Yangilandi: X soniya oldin" va yashil "Jonli".

**Muammo bo'lsa**
- Ro'yxat bo'sh: haydovchilar navbatda emas; H1/H2 ekranlarini tekshiring.
- Login sahifasiga otib yubordi: manzil `/passenger/queue/...` emas, `/passenger` bo'lsin.

## 3. Y1 birinchi mashinadan 1 daqiqaga band qiladi

**Oyna B**
1. Birinchi mashinada "Band qilish" → kirish sahifasiga o'tadi.
2. `91 100 00 03` → kod `123456` → rol: ism `Yo'lovchi Bir`, "Men yo'lovchiman" → tasdiqlash.
3. Band qilish ekraniga **o'zi qaytadi**. O'rindiq 1, kutish vaqti **"1 daqiqa · Sinov"** → "Band qilishni tasdiqlash".

**Kutilgan natija**
- "Sizning bandingiz" ekrani: katta taymer `01:00` dan kamayadi, mashina Cobalt/`01A111AA`, haydovchi ismi, "Qo'ng'iroq", jami 140 000 so'm, "To'lov naqd".

**Muammo bo'lsa**
- "1 daqiqa" varianti yo'q: build `__DEV__` emas. Dev server (`expo start`) ishlating yoki `EXPO_PUBLIC_SHOW_TEST_WAITS=1` bilan build qiling.
- Band qilgach "Afsus, joy qolmadi": boshqa band qolgan; `db reset` qiling.

## 4. Haydovchi band tushganini ko'radi (Y1 bandidan keyin 1 daqiqa ichida)

**Oyna A (H1)**: ekranga qarang.

**Kutilgan natija**
- Ekran tepasida 5 soniya xabar: "Yangi band: Yo'lovchi Bir, 1 o'rin".
- O'rindiqlar: "Jami 4 · O'tirgan 0 · Band 1 · Bo'sh 3".
- "Band qilganlar" ichida: Yo'lovchi Bir, `+998 91 100 00 03`, o'rindiq 1, qizil/ko'k taymer, "Keldi" va "Qo'ng'iroq".
- B oynasida navbat ro'yxatiga qaytsangiz, birinchi mashinada "Bo'sh: 3 / 4" va "Yo'lovchi olmoqda".

**Muammo bo'lsa**
- Xabar kelmadi, lekin band ko'rinadi: yopiq `user:` kanali; "Yangilash" bosing. Zaxira polling 15–45 soniyada o'zi oladi.
- Band umuman ko'rinmaydi: 1 daqiqa o'tib ketgan bo'lishi mumkin (4-qadamni tez bajaring).

## 5. Y1 kelmaydi: band avtomatik bekor, joy qaytadi

**Hech narsa bosmang**, 1 daqiqa kuting (cron har 30 soniyada ishlaydi).

**Kutilgan natija**
- Y1 (oyna B): taymer `00:00` → "Vaqt tugadi" → taxminan 1 soniyadan keyin ekran: **"Band muddati tugadi, o'rindiq bo'shatildi"** va "Boshqa mashina tanlash" tugmasi.
- H1 (oyna A): band qatori yo'qoladi, "Band 0 · Bo'sh 4"; 30 soniya ichida xabar: "Yo'lovchi kelmadi, 1 o'rin bo'shadi".
- Y1 ga ham cron'dan keyin xabar: "Band muddati tugadi, o'rindiq bo'shatildi".
- Studio (ixtiyoriy): `select status, closed_at from public.bookings order by created_at desc limit 1;` → `expired`. Eslatma: cron ishlamaguncha (≤ 30 s) bu yerda hali `active` ko'rinadi, lekin ilova va bo'sh joy hisobi muddatga qarab to'g'ri ishlaydi.

**Tezlashtirish**: kutish o'rniga `docs/sql-snippets/expire-booking-now.sql` ni Studio'da ishga tushiring.

**Muammo bo'lsa**
- 1 daqiqadan keyin ham `active`, xabar yo'q: `cron_status.sql` (2-so'rov: oxirgi ishga tushishlar `failed` emasmi).
- Taymer `00:00` da qotib qoldi: "Qayta urinish" / sahifani yangilang; `get_active_booking` javobini tekshiring.

## 6. Y2 band qiladi, H1 "Keldi" bosadi

**Y2: oyna B**
1. "Boshqa mashina tanlash" → keyin orqaga → "Chiqish" (Y1 chiqadi).
2. Raqam `91 100 00 04` → kod → rol: ism `Yo'lovchi Ikki`, yo'lovchi.
3. Samarqand navbati → birinchi mashinada "Band qilish": **2 o'rindiq**, kutish **15 daqiqa** → tasdiqlash.

**H1: oyna A**
4. Bandni ko'rasiz: Yo'lovchi Ikki, 2 o'rin, "Bo'sh 2". "Keldi" ni bosing.

**Kutilgan natija**
- H1: band qatori yo'qoladi, "Jami 4 · O'tirgan 2 · Band 0 · Bo'sh 2". Bo'sh joy soni "Keldi" dan oldin ham keyin ham 2 (band o'rindiqqa aylandi).
- Y2: ekranda **"Yo'lga xayrli bo'lsin!"** va "Yopish".

**Muammo bo'lsa**
- "Band muddati tugagan": 15 daqiqadan kam vaqt o'tgan bo'lishi kerak; qaytadan band qiling.
- Y2 ekrani o'zgarmadi: "Yangilash" yoki sahifani yangilang (realtime ulanmagan bo'lishi mumkin).

## 7. H1 "Yo'lga chiqdim" bosadi, navbat siljiydi

**H1: oyna A**: "Yo'lga chiqdim". (Kelmagan yo'lovchi qolmagani uchun dialog chiqmaydi.)

**Kutilgan natija**
- H1: yana "Navbatga yozilish" ekrani va pastda "Reys yopildi".
- H2 (oyna C): o'zi **"1-o'rin (jami 1 ta mashina)"** ga o'tadi, "Oldingi" bo'sh ("—").
- B oynasida Samarqand navbati: faqat Nexia, 1-o'rin.

**Muammo bo'lsa**
- "Kelmagan yo'lovchi bor" dialogi chiqdi: faol band qolgan; "Baribir chiqaman" bosing (band `driver_departed` bilan bekor qilinadi).
- H2 da o'rin o'zgarmadi: "Yangilash".

## Oxirida

- Demo'ni qaytadan boshlash: `npx supabase db reset` (hamma foydalanuvchi o'chadi; demo raqamlar qaytadan rol tanlaydi).
- Bildirishnoma outbox'i (`notify`) demo uchun shart emas; Vault sirlari bo'lmasa xabarlar `pending` qoladi, ilova ichidagi xabarlar baribir ishlaydi.