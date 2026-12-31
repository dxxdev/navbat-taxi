# Telegram Ro'yxatdan O'tish va Xatoliklarni Boshqarish Rejasi

## Qisqacha Maqsad
1. Ro'yxatdan o'tish (`/register`) jarayonida foydalanuvchi telefon raqamini kiritib tugmani bosganda, Telegram botga o'tish ko'rsatmasi va tasdiqlash kodi oqimini yaxshilash.
2. Muddatidan oldin profil roli (`/(onboarding)/role`) sahifasiga yo'naltirilib qolishining oldini olish (`guards.ts`).
3. `TELEGRAM_NOT_LINKED` xatosini foydalanuvchiga aniq ko'rsatish: `"Telegram akkauntingiz ulanmagan. Avval botda kontaktni yuboring."`.
4. Bazaviy migratsiyalar va pgTAP testlari orqali ulanmagan raqamlar bilan ro'yxatdan o'tish qat'iy bloklanishini ta'minlash va sinovdan o'tkazish.

## Bosqichma-bosqich Reja

### 1. Guard va Navigatsiya (`mobile/src/core/guards.ts`)
- Sessiya ochilgan, ammo hali profil roli belgilanmagan hollarda (`profile.role === null`), agar foydalanuvchi auth yoki ro'yxatdan o'tish bosqichida bo'lsa, noto'g'ri `ROLE_ROUTE` ga sakrab ketmasligini ta'minlash.

### 2. Xatoliklarni Boshqarish (`mobile/app/(auth)/register.tsx`)
- `signUp`, `resendOtp` va boshqa auth chaqiruvlaridan qaytadigan `TELEGRAM_NOT_LINKED` xatolarini `getErrorCode` orqali aniqlab, `strings.errors.TELEGRAM_NOT_LINKED` xabarini (`"Telegram akkauntingiz ulanmagan. Avval botda kontaktni yuboring."`) foydalanuvchiga `setPhoneError` yoki `showError` orqali aniq ko'rsatish.

### 3. Ma'lumotlar Bazasi va pgTAP Testlari (`supabase/tests/database/`)
- `telegram_contacts` jadvali va `send-sms` Edge Function tekshiruvlarini qamrab oluvchi pgTAP testlarini yuritish va tasdiqlanmagan/ulashilmagan raqamlar ro'yxatdan o'tishda bloklanishini ta'minlash.

### 4. Sifat va Sinov Tekshiruvlari
- `npx supabase test db`
- `npm run typecheck` (`mobile`)
- `npm run lint` (`mobile`)
- `npm test` (`mobile`)
