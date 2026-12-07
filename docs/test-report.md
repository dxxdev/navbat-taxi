# Test hisoboti (18-qism)

> Holat: kod yozish bosqichida tuzilgan. Testlar yozuvchi tomonidan ISHGA TUSHIRILMAGAN,
> topilmalar statik tahlil (kodni o'qish) natijasi. "Natija" ustunini birinchi
> `./scripts/test-all.sh` dan keyin to'ldiring.

## 1. Nima sinaladi

| Qatlam | Fayl | Nimani tekshiradi | Natija |
|---|---|---|---|
| pgTAP | 01–07 (mavjud) | RLS, ro'yxatdan o'tish, haydovchi, navbat, o'rindiq, band qilish, muddat tugashi | _to'ldiring_ |
| pgTAP | 08_full_flow (23) | haydovchi qo'shiladi -> 2 yo'lovchi band qiladi -> "Keldi" -> o'rindiq hisobi; +1 band joyni olmaydi; bekor qilish; invariant (o'tirgan + faol band <= jami) | _to'ldiring_ |
| pgTAP | 09_seat_guard_and_leave (17) | +1 faqat band joy qolganda rad; driver_leave_queue faol bandni bekor qiladi (seated tegilmaydi), xabarlar, qayta chiqish NOT_FOUND, chiqqan mashinaga band yo'q | _to'ldiring_ |
| pgTAP | 10_rls_regression (7) | RLS detektori (probe jadval bilan isbotlangan); anon/authenticated ruxsatlari regressiyasi | _to'ldiring_ |
| Deno | concurrent_booking.ts | 50 yo'lovchi -> 1 bo'sh joy: aynan 1 ta muvaffaqiyat, qolgani SEATS_UNAVAILABLE/PT409, faol bandlar <= bo'sh joy | _to'ldiring_ |
| Deno | concurrent_booking.ts | 10 parallel bir xil idempotency_key: 1 ta band, hammasi bir xil booking_id | _to'ldiring_ |
| jest | errors, format, useCountdown, guards, redirect | xato kodlari matnlari, narx formati, taymer (soxta vaqt), marshrut himoyasi, open-redirect | _to'ldiring_ |
| jest | ConfirmDialog, FareField, SeatStepper | komponent ko'rinishi va callback'lar | _to'ldiring_ |

Ishga tushirish: `./scripts/test-all.sh` (toza baza uchun `RESET_DB=1 ./scripts/test-all.sh`).
Faqat yuk testi: `./scripts/run-load-test.sh`.

## 2. Mavjud testlarni ko'rib chiqish

- Hammasi `begin ... rollback` ichida; fayllar bir-biriga bog'liq emas.
- Ruxsat ma'nosida topilgan xavflar (tuzatilmagan, quyida R1–R4).

## 3. Topilgan xatolar

| # | Xato | Qayerda | Holat |
|---|---|---|---|
| B1 | Jest `moduleNameMapper` buzilgan (`"^@/(": {"*)$": ...}`), `test`/`typecheck` skriptlari yo'q -> `@/` import'li hech bir test ishlamasdi | mobile/package.json | tuzatildi |
| B2 | `strings.test.ts` mavjud bo'lmagan `strings.appName` ni tekshiradi (test yiqiladi, typecheck ham); ilova nomi `NavbatTaxi`, app.json/README da `NavbatTaksi` | l10n | tuzatildi (nom `NavbatTaksi`, test `strings.app.name`) |
| B3 | `useCountdown`: `expiresAt` null/noto'g'ri bo'lsa ham `onExpire` chaqiriladi va `expired = true` (booking.tsx da keraksiz refetch) | core/useCountdown.ts | tuzatildi (+ test) |
| B4 | `book_seat`: bir xil kalit bilan parallel chaqiruvlarda idempotentlik faqat qulfdan OLDIN tekshiriladi. Oxirgi bo'sh joyda g'olibdan keyingi chaqiruvlar o'z bandini SEATS_UNAVAILABLE deb rad etadi | migratsiya passenger_rpc | tuzatildi: yangi migratsiya `book_seat_idempotency_recheck` |
| B5 | `guards.ts` turni oddiy `import { MyDriver }` bilan oladi: bundler ba'zan runtime import qoldiradi va supabase.ts (env talab qiladi) yuklanadi | core/guards.ts | tuzatildi (`import type`) |

B4 tasdiqlash: migratsiyani qo'llashdan OLDIN Deno yuk testining 2-testini ishga tushirsangiz,
10 tadan ~9 tasi `SEATS_UNAVAILABLE` bilan yiqilishi kutiladi; migratsiyadan keyin yashil bo'lishi kerak.

## 4. Tuzatilmagan xavflar / eslatmalar

- R1. pgTAP testlari `998900000001..` va `998907000001` kabi telefonlarni `auth.users` ga qo'shadi
  (unikal). Lokal bazada shu raqamli haqiqiy hisob bo'lsa testlar yiqiladi. Yechim: `RESET_DB=1`.
- R2. `supabase test db` lokal (umumiy) bazada ishlaydi; 06 sozlamalarga tayangan edi (shu qismda
  testning boshiga upsert qo'shildi). Qolgan testlar o'z ma'lumotini o'zi yaratadi.
- R3. Yuk testi lokal Auth rate limit'ga tayanadi: `auth.rate_limit.sign_in_sign_ups` kamida ~100
  bo'lishi kerak (config.jsonc da 1000 qilindi). Production konfigiga ko'chirmang.
- R4. `docs/test-accounts.md` eskirgan: `config.toml` va 6 ta raqamni tilga oladi, hozir
  `config.jsonc` da 2 ta; `approve_driver.sql` aslida `approve-driver.sql`.