-- 15-qism: muddati o'tgan bandlarni avtomatik yopish (pg_cron)

-- ============================================================
-- 1) pg_cron kengaytmasi (Supabase hujjati: pg_catalog sxemasiga o'rnatiladi;
--    jadvallari 'cron' sxemasida: cron.job, cron.job_run_details)
-- ============================================================
create extension if not exists pg_cron with schema pg_catalog;

-- ============================================================
-- 2) private.expire_bookings(): muddati o'tgan faol bandlarni yopadi
--
-- Eslatmalar:
-- - FOR UPDATE SKIP LOCKED: boshqa tranzaksiya (masalan, "Keldi" yoki
--   bekor qilish) qulflab turgan bandga tegmaymiz, keyingi ishga tushishda olinadi.
-- - Qulf tartibi: faqat bookings qulflanadi, queue_entries'ga tegmaymiz va
--   hech narsani kutmaymiz (skip locked), shuning uchun RPC'lar bilan
--   deadlock bo'lmaydi.
-- - READ COMMITTED'da FOR UPDATE qulf olgach WHERE shartini qayta tekshiradi,
--   shuning uchun parallel "seated" bo'lib ulgurgan band yopilmaydi.
-- - Idempotent: yopilgan band qayta tanlanmaydi (status <> 'active'),
--   demak xabar ikki marta yozilmaydi.
-- - seats_occupied o'zgarmaydi: faol band o'rindig'i u yerda hisoblanmagan.
-- ============================================================
create or replace function private.expire_bookings()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  with locked as (
    select b.id
    from public.bookings b
    where b.status = 'active'
      and b.expires_at <= now()
    order by b.expires_at, b.id
    for update skip locked
  ),
  closed as (
    update public.bookings b
       set status    = 'expired',
           closed_at = now()
      from locked l
     where b.id = l.id
    returning b.id, b.passenger_id, b.queue_entry_id, b.seats
  ),
  n_passenger as (
    insert into public.notifications (user_id, type, payload)
    select c.passenger_id,
           'booking.expired',
           jsonb_build_object('booking_id', c.id)
      from closed c
  ),
  n_driver as (
    insert into public.notifications (user_id, type, payload)
    select qe.driver_id,
           'booking.expired_driver',
           jsonb_build_object('booking_id', c.id, 'seats', c.seats)
      from closed c
      join public.queue_entries qe on qe.id = c.queue_entry_id
  )
  -- Ma'lumotni o'zgartiruvchi CTE'lar asosiy so'rovda ishlatilmasa ham to'liq bajariladi
  select count(*)::int into v_count from closed;

  return v_count;
end;
$$;

revoke execute on function private.expire_bookings() from public, anon, authenticated;

-- ============================================================
-- 3) Cron vazifasi: har 30 soniyada
--
-- pg_cron 1.5+ soniyali jadvalni ('30 seconds') qo'llaydi (Supabase'da mavjud).
-- Agar mavjud versiyada ishlamasa, har daqiqada ishlaydigan variantga tushamiz:
-- bu xavfsiz, chunki hisob taymerga bog'liq emas (private.seats_free()
-- expires_at > now() bilan hisoblaydi), cron faqat holat va xabarlar uchun.
-- cron.schedule(nom, ...) bir xil nom bilan qayta chaqirilsa vazifani yangilaydi.
-- ============================================================
do $$
begin
  perform cron.schedule(
    'expire_bookings',
    '30 seconds',
    $job$select private.expire_bookings()$job$
  );
exception when others then
  raise notice 'pg_cron soniyali jadvalni qabul qilmadi (%), har daqiqaga o''tildi', sqlerrm;
  perform cron.schedule(
    'expire_bookings',
    '* * * * *',
    $job$select private.expire_bookings()$job$
  );
end;
$$;