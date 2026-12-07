begin;
select plan(21);

-- Test sozlamalarga bog'liq bo'lmasligi uchun (rollback bilan bekor bo'ladi)
insert into public.settings (key, value) values
  ('booking.max_seats',        '4'::jsonb),
  ('booking.wait_options_min', '[1, 5, 15, 30, 60]'::jsonb)
on conflict (key) do update set value = excluded.value;

-- ============================================================
-- Fixture'lar (postgres sifatida; RLS aylanib o'tiladi)
-- ============================================================
insert into auth.users (id, aud, role, phone) values
  ('00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated', '+998900000001'), -- haydovchi 1
  ('00000000-0000-0000-0000-0000000000a2', 'authenticated', 'authenticated', '+998900000002'), -- haydovchi 2
  ('00000000-0000-0000-0000-0000000000b1', 'authenticated', 'authenticated', '+998900000011'), -- yo'lovchi 1
  ('00000000-0000-0000-0000-0000000000b2', 'authenticated', 'authenticated', '+998900000012'); -- yo'lovchi 2

-- profillarni trigger yaratgan (role = null); rol va ismni belgilaymiz
update public.profiles set role = 'driver',    full_name = 'Haydovchi Bir', phone = '+998900000001'
  where id = '00000000-0000-0000-0000-0000000000a1';
update public.profiles set role = 'driver',    full_name = 'Haydovchi Ikki', phone = '+998900000002'
  where id = '00000000-0000-0000-0000-0000000000a2';
update public.profiles set role = 'passenger', full_name = 'Yolovchi Bir',  phone = '+998900000011'
  where id = '00000000-0000-0000-0000-0000000000b1';
update public.profiles set role = 'passenger', full_name = 'Yolovchi Ikki', phone = '+998900000012'
  where id = '00000000-0000-0000-0000-0000000000b2';

insert into public.drivers (user_id, license_number, status) values
  ('00000000-0000-0000-0000-0000000000a1', 'AA0000001', 'approved'),
  ('00000000-0000-0000-0000-0000000000a2', 'AA0000002', 'approved');

insert into public.vehicles (id, driver_id, model, color, plate_number, seats_total, is_active) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', 'Cobalt', 'Oq',  '01A111AA', 4, true),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a2', 'Nexia',  'Qora','01B222BB', 4, true);

insert into public.cities (id, name_uz, is_active) values
  ('00000000-0000-0000-0000-0000000000d1', 'Nukus', true);

insert into public.stations (id, city_id, name, address, location, is_active) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000d1',
   'Vokzal', 'Vokzal ko''chasi', 'SRID=4326;POINT(59.60 42.46)'::geography, true);

insert into public.routes (id, station_id, destination_name, fare_min, fare_max, duration_min, is_active) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000e1',
   'Xiva', 40000, 80000, 180, true);

-- A: faol navbat yozuvi (4 o'rin); B: chiqib ketgan ('left')
insert into public.queue_entries (id, route_id, vehicle_id, driver_id, status, seats_total, seats_occupied, fare) values
  ('00000000-0000-0000-0000-000000000a0a', '00000000-0000-0000-0000-0000000000f1',
   '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', 'active', 4, 0, 50000),
  ('00000000-0000-0000-0000-000000000b0b', '00000000-0000-0000-0000-0000000000f1',
   '00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a2', 'left', 4, 0, 50000);

-- ============================================================
-- A bloki: yo'lovchi 1
-- ============================================================
do $$ begin
  perform set_config('request.jwt.claims',
    '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', true);
end $$;
set local role authenticated;

-- 1) muvaffaqiyatli band
select is(
  (public.book_seat('00000000-0000-0000-0000-000000000a0a', 2, 15,
                    '11111111-1111-1111-1111-111111111111')->>'seats')::int,
  2,
  'book_seat: 2 o''rindiq muvaffaqiyatli band qilindi'
);

-- 2) bo'sh joy kamaygan (4 - 0 - 2 = 2)
select is(
  public.get_route_queue('00000000-0000-0000-0000-0000000000f1')->'items'->0->'seats'->>'free',
  '2',
  'get_route_queue: band qilingandan keyin bo''sh joy 2'
);

-- 3) bir xil idempotency_key: avvalgi band qaytadi
select is(
  public.book_seat('00000000-0000-0000-0000-000000000a0a', 2, 15,
                   '11111111-1111-1111-1111-111111111111')->>'booking_id',
  public.get_active_booking()->>'booking_id',
  'idempotentlik: takror chaqiruv avvalgi bandni qaytaradi'
);

-- 4) ikkinchi faol band
select throws_ok(
  $$select public.book_seat('00000000-0000-0000-0000-000000000a0a', 1, 15,
                            '22222222-2222-2222-2222-222222222222')$$,
  'PT409', 'ALREADY_HAS_ACTIVE_BOOKING',
  'ikkinchi faol band rad etiladi'
);

-- 5) bo'sh joydan ko'p so'rash (bo'sh = 2, so'ralgan = 3)
select throws_ok(
  $$select public.book_seat('00000000-0000-0000-0000-000000000a0a', 3, 15,
                            '33333333-3333-3333-3333-333333333333')$$,
  'PT409', 'SEATS_UNAVAILABLE',
  'bo''sh joydan ko''p o''rindiq so''rash rad etiladi'
);

-- 6) o'rindiq soni max_seats'dan ko'p
select throws_ok(
  $$select public.book_seat('00000000-0000-0000-0000-000000000a0a', 5, 15,
                            '44444444-4444-4444-4444-444444444444')$$,
  'PT422', 'SEATS_INVALID',
  'max_seats dan ko''p o''rindiq rad etiladi'
);

-- 7) ruxsat etilmagan kutish vaqti
select throws_ok(
  $$select public.book_seat('00000000-0000-0000-0000-000000000a0a', 1, 7,
                            '55555555-5555-5555-5555-555555555555')$$,
  'PT422', 'WAIT_TIME_NOT_ALLOWED',
  'ruxsat etilmagan kutish vaqti rad etiladi'
);

-- 8) chiqib ketgan mashinaga band qilib bo'lmaydi
select throws_ok(
  $$select public.book_seat('00000000-0000-0000-0000-000000000b0b', 1, 15,
                            '66666666-6666-6666-6666-666666666666')$$,
  'PT409', 'ENTRY_NOT_BOOKABLE',
  'status = left bo''lgan navbat yozuviga band qilib bo''lmaydi'
);

-- 12 (oldinroq) kirgan foydalanuvchiga haydovchi telefoni ko'rinadi
select is(
  public.get_route_queue('00000000-0000-0000-0000-0000000000f1')->'items'->0->'driver'->>'phone',
  '+998900000001',
  'get_route_queue: kirgan foydalanuvchi uchun telefon mavjud'
);

-- 9) bekor qilish
select is(
  public.cancel_booking((public.get_active_booking()->>'booking_id')::uuid)->>'status',
  'cancelled',
  'cancel_booking: band bekor qilindi'
);

-- 10) joy qaytdi (4)
select is(
  public.get_route_queue('00000000-0000-0000-0000-0000000000f1')->'items'->0->'seats'->>'free',
  '4',
  'cancel_booking dan keyin bo''sh joy qaytdi'
);

-- 11) faol band qolmadi
select ok(
  public.get_active_booking() is null,
  'get_active_booking: bekor qilingandan keyin null'
);

-- ============================================================
-- B bloki: postgres sifatida holatni tekshirish
-- ============================================================
reset role;

select is(
  (select count(*)::int from public.bookings
    where passenger_id = '00000000-0000-0000-0000-0000000000b1'),
  1,
  'takror chaqiruv ikkinchi band yaratmadi'
);

select is(
  (select count(*)::int from public.notifications
    where user_id = '00000000-0000-0000-0000-0000000000a1' and type = 'booking.new'),
  1,
  'haydovchiga booking.new xabari yuborildi'
);

select is(
  (select count(*)::int from public.notifications
    where user_id = '00000000-0000-0000-0000-0000000000a1' and type = 'booking.cancelled'),
  1,
  'haydovchiga booking.cancelled xabari yuborildi'
);

-- ============================================================
-- C bloki: haydovchi roli
-- ============================================================
do $$ begin
  perform set_config('request.jwt.claims',
    '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);
end $$;
set local role authenticated;

select throws_ok(
  $$select public.book_seat('00000000-0000-0000-0000-000000000a0a', 1, 15,
                            '77777777-7777-7777-7777-777777777777')$$,
  'PT403', 'FORBIDDEN',
  'haydovchi roli bilan book_seat FORBIDDEN beradi'
);

-- ============================================================
-- D bloki: anon
-- ============================================================
reset role;
do $$ begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
end $$;
set local role anon;

select is(
  public.get_route_queue('00000000-0000-0000-0000-0000000000f1')->'items'->0->'driver'->>'phone',
  null::text,
  'get_route_queue: anon uchun telefon null'
);

select throws_ok(
  $$select public.book_seat('00000000-0000-0000-0000-000000000a0a', 1, 15,
                            '88888888-8888-8888-8888-888888888888')$$,
  '42501',
  null,
  'anon book_seat ni chaqira olmaydi (permission denied)'
);

-- ============================================================
-- E bloki: muddati o'tgan band hisobga olinmaydi va yopiladi
-- ============================================================
reset role;

insert into public.bookings (
  id, passenger_id, queue_entry_id, seats, fare_per_seat, status,
  wait_minutes, expires_at, idempotency_key
) values (
  '00000000-0000-0000-0000-00000000e0e0',
  '00000000-0000-0000-0000-0000000000b2',
  '00000000-0000-0000-0000-000000000a0a',
  4, 50000, 'active', 5, now() - interval '1 minute', gen_random_uuid()
);

select is(
  public.get_route_queue('00000000-0000-0000-0000-0000000000f1')->'items'->0->'seats'->>'free',
  '4',
  'muddati o''tgan band bo''sh joyni kamaytirmaydi'
);

do $$ begin
  perform set_config('request.jwt.claims',
    '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', true);
end $$;
set local role authenticated;

select is(
  (public.book_seat('00000000-0000-0000-0000-000000000a0a', 1, 5,
                    '99999999-9999-9999-9999-999999999999')->>'seats')::int,
  1,
  'muddati o''tgan bandi bo''lsa ham yangi band yaratiladi'
);

reset role;

select is(
  (select status from public.bookings where id = '00000000-0000-0000-0000-00000000e0e0'),
  'expired',
  'muddati o''tgan eski band ''expired'' qilib yopildi'
);

select * from finish();
rollback;