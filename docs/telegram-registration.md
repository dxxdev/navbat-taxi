# Telegram Bot Orqali Ro'yxatdan O'tish Qo'llanmasi

Ushbu qo'llanma **NavbatTaxi** tizimida foydalanuvchilar (yo'lovchilar va haydovchilar) Telegram bot yordamida qanday qilib xavfsiz ro'yxatdan o'tishlari va telefon raqamlarini tasdiqlashlari haqida batafsil ma'lumot beradi.

## Nima uchun Telegram bot ishlatiladi?
NavbatTaxi ilovasi foydalanuvchining telefon raqamini haqiqiyligini tekshirish va SMS xarajatlarini kamaytirish hamda xavfsizlikni ta'minlash maqsadida Telegram kontaktlarini ulash va Telegram orqali OTP (bir martalik tasdiqlash) kodlarini yuborish tizimidan foydalanadi.

---

## Ro'yxatdan O'tish Bosqichlari

### 1-qadam: Ilovada ro'yxatdan o'tish ekranini ochish
1. **NavbatTaxi** mobil ilovasini oching.
2. Agar hisobingiz bo'lmasa, **"Ro'yxatdan o'tish"** (`/register`) sahifasiga o'ting.

### 2-qadam: Telegram botga o'tish va kontaktni ulashish
1. Ro'yxatdan o'tish ekranidagi **"Telegram botni ochish"** tugmasini bosing.
2. Telegram ilovasida NavbatTaxi rasmiy boti (`@navbattaxibot`) ochiladi.
3. Bot chatida pastda chiqadigan **"/start"** buyrug'ini yuboring.
4. Bot sizga telefon raqamingizni ulashish uchun maxsus tugmani chiqaradi: **"📱 Telefon raqamni ulashish"**.
5. Shu tugmani bosing va Telegram kontaktingizni botga yuboring.

> **Eslatma:** Kontakt faqat shaxsiy chatda va O'zbekiston telefon raqami (`+998...`) bo'lishi shart.

### 3-qadam: Botdan tasdiqlash xabarini olish
Kontakt muvaffaqiyatli yuborilgandan so'ng, bot quyidagi xabarni yuboradi:
> *✅ Telefon raqamingiz muvaffaqiyatli tasdiqlandi! Endi ilovaga qaytib ro'yxatdan o'tishingiz mumkin.*

### 4-qadam: Ilovada hisob yaratish
1. Mobil ilovaga qayting.
2. Botga ulashgan **telefon raqamingizni** kiriting.
3. Xavfsiz **parol** yarating va uni tasdiqlang.
4. **"Ro'yxatdan o'tish"** tugmasini bosing.

### 5-qadam: SMS / Telegram OTP kodini tasdiqlash
1. Tizim telefon raqamingizga tasdiqlash kodini yuboradi (bu kod Telegram bot orqali chatga keladi).
2. Telegram botingizga kelgan **6 xonali OTP kodni** ilovadagi tasdiqlash maydoniga kiriting.
3. **"Tasdiqlash"** tugmasini bosgach, ro'yxatdan o'tish jarayoni yakunlanadi va siz asosiy sahifaga yo'naltirilasiz.

---

## Tez-tez uchraydigan xatoliklar va yechimlar

- **"Telegram contact not linked" (`TELEGRAM_NOT_LINKED`) xatoligi:**
  *Sabab:* Ilovada kiritilgan telefon raqam hali Telegram bot orqali ulashilmagan.
  *Yechim:* Botga qayta kirib, raqamingizni kontakt sifatida yuboring va qaytadan urinib ko'ring.

- **Faqat O'zbekiston raqamlari qabul qilinadi:**
  *Sabab:* Chet el raqamlari yoki noto'g'ri formatdagi kontakt yuborilgan.
  *Yechim:* Faqatgina `+998` bilan boshlanuvchi mobil raqamingizni ulashing.

- **OTP kod kelmadi:**
  *Sabab:* Telegram bot bilan chat boshlanmagan bo'lishi mumkin.
  *Yechim:* Botga `/start` buyrug'ini yuborib, qaytadan kodni so'rang.
