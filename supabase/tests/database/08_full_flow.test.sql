begin;
select plan(23);

-- Foydalanuvchi sifatida ishlash (authenticated + JWT claims).
-- Chaqirishdan oldin doim `reset role;` qiling.
create function pg_temp.act_as(p_uid uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_uid::text, true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;

-- ============================================================
-- Tayyorgarlik (postgres sifatida). Sozlamalar test ichida belgilanadi.
-- ============================================================
insert into public.settings (key, value) values
  ('driver.auto_approve',      'true'::jsonb),
  ('booking.max_seats',        '4'::jsonb),
  ('booking.wait_options_min', '[1, 5, 15, 30, 60]'::jsonb),
  ('queue.geofence_enabled',   'false'::jsonb)
on conflict (key) do update set value = excluded.value;

insert into auth.users (id, aud, role, phone) values
  ('00000000-0000-0000-0000-0000000008d1', 'authenticated', 'authenticated', '998908000001'), -- haydovchi
  ('00000000-0000-0000-0000-0000000008a1', 'authenticated', 'authenticated', '998908000011'), -- P1
  ('00000000-0000-0000-0000-0000000008a2', 'authenticated', 'authenticated', '998908000012'), -- P2
  ('00000000-0000-0000-0000-0000000008a3', 'authenticated', 'authenticated', '998908000013'); -- P3

update public.profiles set role = 'driver', full_name = 'Haydovchi Oqim'
  where id = '00000000-0000-0000-0000-0000000008d1';
update public.profiles set role = 'passenger', full_name = 'Yolovchi Bir'
  where id = '00000000-0000-0000-0000-0000000008a1';
update public.profiles set role = 'passenger', full_name = 'Yolovchi Ikki'
  where id = '00000000-0000-0000-0000-0000000008a2';
update public.profiles set role = 'passenger', full_name = 'Yolovchi Uch'
  where id = '00000000-0000-0000-0000-0000000008a3';

insert into public.cities (id, name_uz, is_active)
values ('00000000-0000-0000-0000-0000000008c1', 'Oqim shahar', true);

insert into public.stations (id, city_id, name, address, location, is_active)
values ('00000000-0000-0000-0000-000000000851', '00000000-0000-0000-0000-0000000008c1',
        'Oqim vokzal', 'Oqim manzil', 'SRID=4326;POINT(59.6 42.46)'::geography, true);

insert into public.routes (id, station_id, destination_name, fare_min, fare_max, duration_min, is_active)
values ('00000000-0000-0000-0000-000000000871', '00000000-0000-0000-0000-000000000851',
        'Oqim manzil', 50000, 100000, 180, true);

-- ============================================================
-- 1-2) Haydovchi ro'yxatdan o'tadi va navbatga qo'shiladi
-- ============================================================
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000008d1');

select is(
  (public.driver_register('LIC-FLOW',
     '00000000-0000-0000-0000-0000000008d1/l.jpg',
     '{"model":"Cobalt","color":"Oq","plate_number":" 01f 800 aa ","seats_total":4,
       "photo_path":"00000000-0000-0000-0000-0000000008d1/v.jpg"}'::jsonb))->>'driver_status',
  'approved', 'oqim: haydovchi ro''yxatdan o''tdi (auto_approve)');

select is(
  (public.driver_join_queue(
     '00000000-0000-0000-0000-000000000871',
     (select v.id from public.vehicles v where v.plate_number = '01F800AA'),
     4, 70000)->>'queue_position')::int,
  1, 'oqim: haydovchi navbatga 1-o''rinda qo''shildi');

-- ============================================================
-- 3-7) Yo'lovchilar band qiladi
-- ============================================================
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000008a1');

select is(
  (public.book_seat(
     (public.get_route_queue('00000000-0000-0000-0000-000000000871')->'items'->0->>'entry_id')::uuid,
     2, 15, 'aaaaaaaa-0000-0000-0000-000000000001')->>'seats')::int,
  2, 'oqim: P1 2 o''rindiq band qildi');

select is(
  public.get_route_queue('00000000-0000-0000-0000-000000000871')->'items'->0->'seats'->>'free',
  '2', 'oqim: P1 dan keyin bo''sh joy 2');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000008a2');

select is(
  (public.book_seat(
     (public.get_route_queue('00000000-0000-0000-0000-000000000871')->'items'->0->>'entry_id')::uuid,
     1, 5, 'bbbbbbbb-0000-0000-0000-000000000002')->>'seats')::int,
  1, 'oqim: P2 1 o''rindiq band qildi');

select is(
  public.get_route_queue('00000000-0000-0000-0000-000000000871')->'items'->0->'seats',
  '{"total":4,"seated":0,"booked":3,"free":1}'::jsonb,
  'oqim: o''rindiqlar hisobi (jami 4, band 3, bo''sh 1)');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000008a3');

select throws_ok(
  $$ select public.book_seat(
       (public.get_route_queue('00000000-0000-0000-0000-000000000871')->'items'->0->>'entry_id')::uuid,
       2, 15, 'cccccccc-0000-0000-0000-000000000003') $$,
  'PT409', 'SEATS_UNAVAILABLE', 'oqim: P3 bo''sh joydan ko''p so''raydi -> rad');

-- ============================================================
-- 8-9) Haydovchi o'z navbatini ko'radi
-- ============================================================
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000008d1');

select is((public.get_driver_queue()->>'free_seats')::int, 1,
  'oqim: haydovchi ko''rinishida bo''sh joy 1');
select is(jsonb_array_length(public.get_driver_queue()->'bookings'), 2,
  'oqim: haydovchi 2 ta faol bandni ko''radi');

-- ============================================================
-- 10-15) "Keldi": P1 (2 o'rindiq) o'tirdi
-- ============================================================
select lives_ok(
  $$ select public.driver_mark_arrived(
       (select b.v->>'id'
          from jsonb_array_elements(public.get_driver_queue()->'bookings') as b(v)
         where (b.v->>'seats')::int = 2)::uuid) $$,
  'oqim: Keldi (P1) ishladi');

select is((public.get_driver_queue()->'entry'->>'seats_occupied')::int, 2,
  'oqim: Keldi dan keyin seats_occupied = 2');
select is((public.get_driver_queue()->>'free_seats')::int, 1,
  'oqim: Keldi bo''sh joy sonini o''zgartirmaydi');

reset role;
select is(
  (select status from public.bookings where passenger_id = '00000000-0000-0000-0000-0000000008a1'),
  'seated', 'oqim: P1 bandi seated');
select ok(
  exists (select 1 from public.notifications
           where user_id = '00000000-0000-0000-0000-0000000008a1' and type = 'booking.seated'),
  'oqim: P1 ga booking.seated xabari yozildi');

select pg_temp.act_as('00000000-0000-0000-0000-0000000008a1');
select ok(public.get_active_booking() is null,
  'oqim: P1 da faol band qolmadi');

-- ============================================================
-- 16-19) "+1 o'tirdi" band qilingan (P2) joyni egallay olmaydi
-- ============================================================
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000008d1');

select is(
  public.driver_change_seats(1)->'seats',
  '{"total":4,"seated":3,"booked":1,"free":0}'::jsonb,
  'oqim: +1 (bo''sh joy 1 ta edi) ruxsat');

select throws_ok(
  $$ select public.driver_change_seats(1) $$,
  'PT409', 'NO_FREE_SEAT_FOR_INCREMENT',
  'oqim: qolgan joy P2 uchun band, +1 rad etiladi');

reset role;
select is(
  (select seats_occupied from public.queue_entries
    where driver_id = '00000000-0000-0000-0000-0000000008d1'),
  3, 'oqim: rad etilgan +1 seats_occupied ni o''zgartirmadi');

select pg_temp.act_as('00000000-0000-0000-0000-0000000008a3');
select throws_ok(
  $$ select public.book_seat(
       (select (public.get_route_queue('00000000-0000-0000-0000-000000000871')->'items'->0->>'entry_id')::uuid),
       1, 15, 'dddddddd-0000-0000-0000-000000000004') $$,
  'PT409', 'SEATS_UNAVAILABLE', 'oqim: mashina to''lgach P3 band qila olmaydi');

-- ============================================================
-- 20-23) P2 bekor qiladi, joy qaytadi, invariantlar
-- ============================================================
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000008a2');
select is(
  public.cancel_booking((public.get_active_booking()->>'booking_id')::uuid)->>'status',
  'cancelled', 'oqim: P2 bandni bekor qildi');

reset role;
select is(
  private.seats_free((select id from public.queue_entries
                       where driver_id = '00000000-0000-0000-0000-0000000008d1')),
  1, 'oqim: bekor qilingach bo''sh joy 1');

select ok(
  (select qe.seats_occupied
          + coalesce(sum(b.seats) filter (where b.status = 'active' and b.expires_at > now()), 0)
          <= qe.seats_total
     from public.queue_entries qe
     left join public.bookings b on b.queue_entry_id = qe.id
    where qe.driver_id = '00000000-0000-0000-0000-0000000008d1'
    group by qe.id),
  'oqim: invariant: o''tirgan + faol band <= jami');

select is(
  (select count(*)::int from public.notifications
    where user_id = '00000000-0000-0000-0000-0000000008d1' and type = 'booking.new'),
  2, 'oqim: haydovchiga faqat 2 ta booking.new (rad etilganlari yozilmagan)');

select * from finish();
rollback;