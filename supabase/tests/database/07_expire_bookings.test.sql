begin;
select plan(14);

-- Mahalliy bazada qolgan eski ma'lumot hisobni buzmasligi uchun avval tozalaymiz
-- (hammasi baribir rollback bilan bekor bo'ladi)
do $$ begin perform private.expire_bookings(); end $$;

-- ============================================================
-- Ma'lumotlar (postgres sifatida)
-- ============================================================
insert into auth.users (id, aud, role, phone) values
  ('00000000-0000-0000-0000-0000000f00d1', 'authenticated', 'authenticated', '998907000001'), -- haydovchi
  ('00000000-0000-0000-0000-0000000f00a1', 'authenticated', 'authenticated', '998907000011'), -- yo'lovchi 1 (faol, muddati bor)
  ('00000000-0000-0000-0000-0000000f00a2', 'authenticated', 'authenticated', '998907000012'), -- yo'lovchi 2 (muddati o'tgan)
  ('00000000-0000-0000-0000-0000000f00a3', 'authenticated', 'authenticated', '998907000013'), -- yo'lovchi 3 (seated)
  ('00000000-0000-0000-0000-0000000f00a4', 'authenticated', 'authenticated', '998907000014'); -- yo'lovchi 4 (cancelled)

update public.profiles set role = 'driver', full_name = 'Haydovchi Cron'
  where id = '00000000-0000-0000-0000-0000000f00d1';
update public.profiles set role = 'passenger'
  where id in ('00000000-0000-0000-0000-0000000f00a1', '00000000-0000-0000-0000-0000000f00a2',
               '00000000-0000-0000-0000-0000000f00a3', '00000000-0000-0000-0000-0000000f00a4');

insert into public.drivers (user_id, license_number, status)
values ('00000000-0000-0000-0000-0000000f00d1', 'CRON001', 'approved');

insert into public.vehicles (id, driver_id, model, color, plate_number, seats_total, is_active)
values ('00000000-0000-0000-0000-0000000f00e1', '00000000-0000-0000-0000-0000000f00d1',
        'Cobalt', 'Oq', '01X700CR', 4, true);

insert into public.cities (id, name_uz, is_active)
values ('00000000-0000-0000-0000-0000000f00c1', 'Cron shahar', true);

insert into public.stations (id, city_id, name, location, is_active)
values ('00000000-0000-0000-0000-0000000f0051', '00000000-0000-0000-0000-0000000f00c1',
        'Cron vokzal', 'SRID=4326;POINT(59.6 42.46)'::geography, true);

insert into public.routes (id, station_id, destination_name, fare_min, fare_max, duration_min, is_active)
values ('00000000-0000-0000-0000-0000000f0071', '00000000-0000-0000-0000-0000000f0051',
        'Cron manzil', 40000, 80000, 120, true);

-- 4 o'rindiq, 1 tasi allaqachon o'tirgan (b3 "Keldi" bosilgan)
insert into public.queue_entries
  (id, route_id, vehicle_id, driver_id, status, seats_total, seats_occupied, fare)
values ('00000000-0000-0000-0000-0000000f00f1', '00000000-0000-0000-0000-0000000f0071',
        '00000000-0000-0000-0000-0000000f00e1', '00000000-0000-0000-0000-0000000f00d1',
        'active', 4, 1, 50000);

insert into public.bookings
  (id, passenger_id, queue_entry_id, seats, fare_per_seat, status, wait_minutes,
   expires_at, seated_at, closed_at, cancel_reason, idempotency_key)
values
  -- b1: faol, muddati bor (tegilmasligi kerak)
  ('00000000-0000-0000-0000-0000000f00b1', '00000000-0000-0000-0000-0000000f00a1',
   '00000000-0000-0000-0000-0000000f00f1', 1, 50000, 'active', 15,
   now() + interval '10 minutes', null, null, null, gen_random_uuid()),
  -- b2: faol, lekin muddati o'tgan, cron hali yopmagan (2 o'rindiq)
  ('00000000-0000-0000-0000-0000000f00b2', '00000000-0000-0000-0000-0000000f00a2',
   '00000000-0000-0000-0000-0000000f00f1', 2, 50000, 'active', 5,
   now() - interval '1 minute', null, null, null, gen_random_uuid()),
  -- b3: seated (muddati o'tgan bo'lsa ham tegilmasligi kerak)
  ('00000000-0000-0000-0000-0000000f00b3', '00000000-0000-0000-0000-0000000f00a3',
   '00000000-0000-0000-0000-0000000f00f1', 1, 50000, 'seated', 5,
   now() - interval '2 minutes', now() - interval '3 minutes', now() - interval '3 minutes',
   null, gen_random_uuid()),
  -- b4: cancelled (tegilmasligi kerak)
  ('00000000-0000-0000-0000-0000000f00b4', '00000000-0000-0000-0000-0000000f00a4',
   '00000000-0000-0000-0000-0000000f00f1', 1, 50000, 'cancelled', 5,
   now() - interval '2 minutes', null, now() - interval '3 minutes',
   'passenger', gen_random_uuid());

-- ============================================================
-- Cron ishga tushishidan OLDIN
-- ============================================================
-- 4 - 1 (o'tirgan) - 1 (b1) = 2. Agar b2 (2 o'rin) hisoblansa, natija 0 bo'lardi.
select is(private.seats_free('00000000-0000-0000-0000-0000000f00f1'), 2,
  'cron''dan oldin: muddati o''tgan band joyni band qilib turmaydi');

select is((select status from public.bookings where id = '00000000-0000-0000-0000-0000000f00b2'),
  'active', 'cron''dan oldin: b2 bazada hali ''active'' (hisob taymerga bog''liq emas)');

-- ============================================================
-- expire_bookings()
-- ============================================================
select is(private.expire_bookings(), 1, 'faqat 1 ta band yopildi');

select is(
  (select status || ':' || (closed_at is not null)::text from public.bookings
    where id = '00000000-0000-0000-0000-0000000f00b2'),
  'expired:true', 'b2 expired va closed_at to''ldirilgan');

select is(
  (select count(*)::int from public.notifications
    where user_id = '00000000-0000-0000-0000-0000000f00a2'
      and type = 'booking.expired'
      and payload = jsonb_build_object('booking_id', '00000000-0000-0000-0000-0000000f00b2'::uuid)),
  1, 'yo''lovchiga booking.expired xabari yozildi');

select is(
  (select payload from public.notifications
    where user_id = '00000000-0000-0000-0000-0000000f00d1'
      and type = 'booking.expired_driver'),
  jsonb_build_object('booking_id', '00000000-0000-0000-0000-0000000f00b2'::uuid, 'seats', 2),
  'haydovchiga booking.expired_driver xabari (booking_id, seats) yozildi');

select is(private.seats_free('00000000-0000-0000-0000-0000000f00f1'), 2,
  'yopilgandan keyin ham bo''sh joy o''zgarmadi');

-- ============================================================
-- Tegilmasligi kerak bo'lgan bandlar
-- ============================================================
select is((select status from public.bookings where id = '00000000-0000-0000-0000-0000000f00b1'),
  'active', 'muddati bor faol band (b1) tegilmadi');
select is((select status from public.bookings where id = '00000000-0000-0000-0000-0000000f00b3'),
  'seated', 'seated band (b3) tegilmadi');
-- cancelled: statusi ham, sababi ham o'zgarmagan
select is((select status || ':' || cancel_reason from public.bookings
            where id = '00000000-0000-0000-0000-0000000f00b4'),
  'cancelled:passenger', 'cancelled band (b4) tegilmadi');

-- ============================================================
-- Idempotentlik
-- ============================================================
select is(private.expire_bookings(), 0, 'ikkinchi chaqiruvda hech narsa yopilmaydi');

select is(
  (select count(*)::int from public.notifications
    where type in ('booking.expired', 'booking.expired_driver')
      and user_id in ('00000000-0000-0000-0000-0000000f00d1', '00000000-0000-0000-0000-0000000f00a1',
                      '00000000-0000-0000-0000-0000000f00a2', '00000000-0000-0000-0000-0000000f00a3',
                      '00000000-0000-0000-0000-0000000f00a4')),
  2, 'xabarlar ikki marta yozilmadi (1 yo''lovchiga + 1 haydovchiga)');

-- ============================================================
-- Ruxsatlar va cron vazifasi
-- ============================================================
set local role authenticated;
select throws_ok($$ select private.expire_bookings() $$, '42501', null,
  'authenticated expire_bookings()ni chaqira olmaydi');
reset role;

select ok(
  exists (select 1 from cron.job
           where jobname = 'expire_bookings'
             and command like '%private.expire_bookings()%'),
  'cron vazifasi ''expire_bookings'' ro''yxatdan o''tgan');

select * from finish();
rollback;