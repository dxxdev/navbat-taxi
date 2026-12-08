# Build: Web va Android

Talab: Node ≥ 22.13 (Expo SDK 58), `cd mobile && npm install`.

## Web

```bash
# staging / production (mobile/.env.staging.local kerak, git'ga tushmaydi)
./scripts/build-web.sh

# faqat shu kompyuterda sinash (mobile/.env.local, lokal Supabase)
USE_LOCAL_ENV=1 ./scripts/build-web.sh
npx serve mobile/dist -s -l 8081      # -s: barcha yo'l index.html ga
```

`mobile/.env.staging.local` namunasi:

```env
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
# Staging demo uchun (1 va 5 daqiqalik kutishni ko'rsatadi). Production'da QO'YMANG:
EXPO_PUBLIC_SHOW_TEST_WAITS=1
```

Skript lokal manzilni (`127.0.0.1`, `192.168.*`, `10.0.2.2`) staging build'ga yo'latmaydi.

### SPA yo'naltirishi (barcha yo'l → `index.html`)

Aks holda `/passenger/queue/<id>` ni brauzerda yangilaganda 404 chiqadi.
- **Netlify**: `mobile/public/_redirects` (tayyor, build `dist/` ga ko'chiradi).
- **Firebase Hosting** (`firebase.json`):
  ```json
  { "hosting": { "public": "mobile/dist", "ignore": ["firebase.json"],
      "rewrites": [{ "source": "**", "destination": "/index.html" }] } }
  ```
- **Vercel** (`vercel.json`, deploy qilinadigan papkada):
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
  ```

### Web'da qo'lda tekshiruv ro'yxati

- [ ] Kontent kengligi 600 px bilan markazlangan (1920 px oynada ham; yo'lovchi, haydovchi, login, rol ekranlari).
- [ ] Rasm tanlash: guvohnoma va mashina rasmi fayl oynasi orqali tanlanadi, ko'rinish (preview) chiqadi, yuborilganda Storage'ga yuklanadi (Studio → Storage → `driver-documents/<uid>/...`).
- [ ] Katta (> 5 MB) yoki PDF fayl: o'zbekcha xato Snackbar'da.
- [ ] `ConfirmDialog` / `InfoDialog` ochiladi (bekor qilish, "Navbatdan chiqish", "Yo'lga chiqdim" ogohlantirishi). `Alert.alert` ishlatilmagan.
- [ ] `tel:` havolalari: kompyuterda ko'pincha hech narsa ochilmaydi (dastur yo'q), xatosiz qoladi. Telefon brauzerida terish ochiladi, raqam `+998...` bilan.
- [ ] Sahifani yangilash (F5): sessiya saqlanadi (login so'ralmaydi), rol bo'yicha to'g'ri bo'limga o'tadi.
- [ ] Chuqur havolalar: `/passenger/queue/<routeId>` ni yangi tabda to'g'ridan-to'g'ri ochish (kirmasdan) ishlaydi; `/passenger/booking` kirmagan holda login'ga yo'naltiradi; login'dan keyin qaytadi.
- [ ] "Jonli" nuqta yashil (ochiq `route:*` kanali anon uchun ishlayapti).
- [ ] Brauzer qorong'i rejimida ekran buzilmaydi (ilova faqat yorug' mavzuda).

## Android (APK)

Ikki yo'l bor. **EAS Build soddaroq**: Android Studio, JDK, SDK kerak emas, Windows'da ham bir xil ishlaydi. Lokal yo'l tezroq, lekin sozlash murakkab.

### A) EAS Build (tavsiya)

Bir martalik:
```bash
cd mobile
npx eas-cli@latest login
npx eas-cli@latest init            # app.json ga extra.eas.projectId yozadi
# env (EXPO_PUBLIC_* oshkor qiymatlar, sir emas):
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value https://<ref>.supabase.co --environment preview --visibility plaintext
npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value sb_publishable_... --environment preview --visibility plaintext
npx eas-cli@latest env:create --name EXPO_PUBLIC_SHOW_TEST_WAITS --value 1 --environment preview --visibility plaintext
```
(`env:create` bayroqlari eas-cli versiyasiga qarab farq qilishi mumkin: `npx eas-cli env:create --help`.)

Build:
```bash
./scripts/build-android.sh           # = eas build -p android --profile preview
```
Tugagach EAS havola va QR beradi: telefonda ochib APK o'rnatiladi (ichki tarqatish).

### B) Lokal

JDK 17 va Android SDK kerak.
```bash
./scripts/build-android.sh local     # prebuild + gradlew assembleRelease
```
APK: `mobile/android/app/build/outputs/apk/release/app-release.apk`. Debug kalit bilan imzolanadi (faqat ichki sinov uchun).

### MUHIM: release APK va http

Release APK **https** talab qiladi (Android cleartext'ni bloklaydi). Shuning uchun:
- `http://192.168.x.x:54321` (lokal Supabase) faqat **Expo Go / development build** da ishlaydi.
- Release/preview APK uchun staging (`https://<ref>.supabase.co`, `docs/staging.md`) yoki lokal Supabase'ni https tunnel orqali bering (masalan `cloudflared tunnel --url http://localhost:54321`, so'ng URL sifatida shu https manzil; realtime wss ham o'tadi).
- `usesCleartextTraffic` ni yoqishni tavsiya qilmayman (xavfsizlik).

## Haqiqiy telefonda lokal Supabase (Expo Go / dev build)

1. Telefon va kompyuter bitta Wi-Fi'da.
2. Kompyuter LAN IP'si: Windows `ipconfig` (IPv4), macOS `ipconfig getifaddr en0`, Linux `hostname -I`.
3. `mobile/.env.local`:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=http://192.168.x.x:54321
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<supabase status dagi kalit>
   ```
   Diqqat: `./scripts/sync-env.sh` (va `dev-up.sh`) bu faylni qayta yozadi va URL'ni bo'sh qoldiradi, keyin URL'ni qaytadan yozing.
4. Windows xavfsizlik devori: 54321 (Supabase) va 8081 (Metro) portlariga kiruvchi ulanishga ruxsat.
5. `npx expo start -c`. Qo'ng'iroq `tel:` telefonda ishlaydi.

Android emulyator: URL bo'sh qoldirilsa avtomatik `http://10.0.2.2:54321`.