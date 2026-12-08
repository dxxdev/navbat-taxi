# Test hisoblari

Sinov raqamlari `supabase/config.jsonc` dagi `auth.sms.test_otp` bo'limida. Haqiqiy SMS yuborilmaydi, kod hammasi uchun: **123456**. O'zgartirgach Supabase'ni qayta ishga tushiring (`npx supabase stop` → `./scripts/dev-up.sh`).

| Raqam (ilovada) | To'liq | Demo vazifasi |
|---|---|---|
| `90 123 45 67` | 998901234567 | umumiy sinov |
| `12 345 67 89` | 998123456789 | umumiy sinov |
| `91 100 00 01` | 998911000001 | H1: haydovchi 1 |
| `91 100 00 02` | 998911000002 | H2: haydovchi 2 |
| `91 100 00 03` | 998911000003 | Y1: yo'lovchi 1 |
| `91 100 00 04` | 998911000004 | Y2: yo'lovchi 2 |

> Bir hisob = bitta rol. Rolni noto'g'ri tanlasangiz: `npx supabase db reset`.
> pgTAP testlari `99890...` raqamlarini ishlatadi, demo raqamlari ular bilan to'qnashmaydi.

Demo: `docs/demo-script.md`.

## Qo'lda tekshirish

Studio: http://127.0.0.1:54323

```sql
select p.phone, p.full_name, p.role, d.status as driver_status
from public.profiles p
left join public.drivers d on d.user_id = p.id
order by p.created_at;
```

## Foydali SQL'lar (`docs/sql-snippets/`)

- `approve-driver.sql`: haydovchini tasdiqlash (`driver.auto_approve = false` bo'lganda)
- `insert-booking.sql`: qo'lda band yaratish
- `expire-booking-now.sql`: band muddatini o'tmishga surish (hozir demo Y1 raqami uchun)
- `cron_status.sql`: `pg_cron` holati

## Tasdiqlash rejimi (driver.auto_approve)

```sql
update public.settings set value = 'false'::jsonb where key = 'driver.auto_approve'; -- o'chirish
update public.settings set value = 'true'::jsonb  where key = 'driver.auto_approve'; -- yoqish
```

Kalit faqat YANGI ro'yxatdan o'tishlarga ta'sir qiladi.