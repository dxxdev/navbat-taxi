# Dizayn tokenlari

Manba: Figma "NavbatTaxi · 01 Asoslar". Kodda: `mobile/src/core/tokens.ts`, tema: `mobile/src/core/theme.ts`.
Yangi rang yoki o'lcham kerak bo'lsa, avval Figma'ga qo'shiladi, keyin shu fayllarga.

## Ranglar
| Token | Qiymat | Vazifasi |
|---|---|---|
| primary | #006B56 | asosiy amal, havola |
| pressed | #005442 | bosilgan holat |
| tint | #DDF3EB | tanlangan holat foni |
| ink | #142621 | asosiy matn |
| muted | #4F625A | ikkilamchi matn |
| canvas | #F4F7F5 | ekran foni |
| surface | #FFFFFF | karta, dialog |
| outline | #778982 | boshqaruv chegarasi |
| divider | #D6E0DB | ajratuvchi chiziq |
| disabled / disabledInk | #E8EEEA / #53675D | o'chirilgan holat |
| success, warning, error (+ Bg) | #17633B, #774800, #A32B33 | holat ranglari |
| hero / signal | #102E26 / #8EF0C7 | to'q sirt va urg'u |

Qoida: oddiy matn kontrasti kamida 4,5:1, muhim ikonka va chegaralar 3:1.
Xatolikni faqat rang bilan bildirma: ikonka va izoh qo'sh.

## Matn (Inter)
Paper variantlari: displayLarge/Medium = Yirik 40/48, displaySmall = Raqam 32/40,
headlineLarge = Sarlavha 32/40, headlineMedium = Bolim 24/32, titleLarge = Nomi 20/28,
bodyLarge = Matn 16/24, bodyMedium = Ixcham 14/20, labelLarge = Tugma 14/20, labelSmall = Izoh 12/16.

## O'lchamlar
- Oraliq: 4, 8, 16, 24, 32, 40, 48, 64, 80 (bazaviy qadam 8).
- Radius: 0, 8, 12, 16, 24, 999.
- Telefon: 360 px, 4 ustun, 16 px oraliq va chet. Web: kontent 600 px.
- Bosish maydoni >= 44 × 44; tugma balandligi 52.
- Fokus: 2 px asosiy rangli halqa, 2 px tashqi oraliq.