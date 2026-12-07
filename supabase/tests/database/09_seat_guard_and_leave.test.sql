begin;
select plan(17);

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
-- Tayyorgarlik (postgres sifatida)
-- ============================================================
insert into public.settings (key, value) values
  ('booking.max_seats',        '4'::jsonb),
  ('booking.wait_options_min', '[1, 5, 15, 30, 60]'::jsonb)
on conflict (key) do update set value = excluded.value;

insert into auth.users (id, aud, role, phone) values
  ('00000000-0000-0000-0000-0000000009d1', 'authenticated', 'authenticated', '998909000001'), -- haydovchi
  ('00000000-0000-0000-0000-0000000009a1', 'authenticated', 'authenticated', '998909000011'), -- Q1
  ('00000000-0000-0000-0000-0000000009a2', 'authenticated', 'authenticated', '998909000012'), -- Q2
  ('00000000-0000-0000-0000-0000000009a3', 'authenticated', 'authenticated', '998909000013'); -- Q3

update public.profiles set role = 'driver', full_name = 'Haydovchi Chiqish'
  where id = '00000000-0000-0000-0000-0000000009d1';
update public.profiles set role = 'passenger', full_name = 'Q1 yolovchi'
  where id = '00000000-0000-0000-0000-0000000009a1';
update public.profiles set role = 'passenger', full_name = 'Q2 yolovchi'
  where id = '00000000-0000-0000-0000-0000000009a2';
update public.profiles set role = 'passenger', full_name = 'Q3 yolovchi'
  where id = '00000000-0000-0000-0000-0000000009a3';

insert into public.drivers (user_id, license_number, status)
values ('00000000-0000-0000-0000-0000000009d1', 'LIC-LEAVE', 'approved');

insert into public.vehicles (id, driver_id, model, color, plate_number, seats_total, is_active)
values ('00000000-0000-0000-0000-0000000009e1', '00000000-0000-0000-0000-0000000009d1',
        'Nexia', 'Qora', '01L900AA', 4, true);

insert into public.cities (id, name_uz, is_active)
values ('00000000-0000-0000-0000-0000000009c1', 'Chiqish shahar', true);

insert into public.stations (id, city_id, name, address, location, is_active)
values ('00000000-0000-0000-0000-000000000951', '00000000-0000-0000-0000-0000000009c1',
        'Chiqish vokzal', 'Manzil', 'SRID=4326;POINT(59.6 42.46)'::geography, true);

insert into public.routes (id, station_id, destination_name, fare_min, fare_max, duration_min, is_active)
values ('00000000-0000-0000-0000-000000000971', '00000000-0000-0000-0000-000000000951',
        'Chiqish manzil', 40000, 80000, 120, true);

insert into public.queue_entries (id, route_id, vehicle_id, driver_id, status, seats_total, seats_occupied, fare)
values ('00000000-0000-0000-0000-0000000009f1', '00000000-0000-0000-0000-000000000971',
        '00000000-0000-0000-0000-0000000009e1', '00000000-0000-0000-0000-0000000009d1',
        'active', 4, 0, 50000);

-- ============================================================
-- (b) "+1 o'tirdi" band qilingan joyni egallay olmaydi
-- ============================================================
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000009a1');
select is(
  (public.book_seat('00000000-0000-0000-0000-0000000009f1', 2, 15,
     '11111111-0000-0000-0000-000000000001')->>'seats')::int,
  2, 'Q1 2 o''rindiq band qildi');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000009a2');
select is(
  (public.book_seat('00000000-0000-0000-0000-0000000009f1', 2, 15,
     '22222222-0000-0000-0000-000000000002')->>'seats')::int,
  2, 'Q2 2 o''rindiq band qildi');

select is(
  public.get_route_queue('00000000-0000-0000-0000-000000000971')->'items'->0->'seats'->>'free',
  '0', 'ikkala band 4 o''rindiqni to''liq egalladi, bo''sh joy 0');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000009d1');
select throws_ok(
  $$ select public.driver_change_seats(1) $$,
  'PT409', 'NO_FREE_SEAT_FOR_INCREMENT',
  '+1 faqat band qilingan joylar qolganda rad etiladi');

reset role;
select is(
  (select seats_occupied from public.queue_entries
    where id = '00000000-0000-0000-0000-0000000009f1'),
  0, 'rad etilgan +1 seats_occupied ni o''zgartirmadi');

-- ============================================================
-- (c) driver_leave_queue bandlarni bekor qiladi
-- ============================================================
select pg_temp.act_as('00000000-0000-0000-0000-0000000009d1');
select lives_ok(
  $$ select public.driver_mark_arrived(
       (select b.v->>'id'
          from jsonb_array_elements(public.get_driver_queue()->'bookings') as b(v)
         where b.v->>'passenger_name' = 'Q1 yolovchi')::uuid) $$,
  'Q1 uchun Keldi bosildi (seated)');

select is(
  (public.driver_leave_queue()->>'cancelled_bookings')::int,
  1, 'driver_leave_queue faqat faol bandni (Q2) bekor qildi');

reset role;
select is(
  (select b.status || ':' || b.cancel_reason from public.bookings b
    where b.passenger_id = '00000000-0000-0000-0000-0000000009a2'),
  'cancelled:driver_left', 'Q2 bandi cancelled / driver_left');

select is(
  (select b.status from public.bookings b
    where b.passenger_id = '00000000-0000-0000-0000-0000000009a1'),
  'seated', 'Q1 ning seated bandiga tegilmadi');

select is(
  (select status from public.queue_entries where id = '00000000-0000-0000-0000-0000000009f1'),
  'left', 'navbat yozuvi left bo''ldi');

select is(
  (select count(*)::int from public.notifications
    where user_id = '00000000-0000-0000-0000-0000000009a2'
      and type = 'booking.cancelled' and payload->>'reason' = 'driver_left'),
  1, 'Q2 ga booking.cancelled (driver_left) xabari yozildi');

select is(
  (select count(*)::int from public.notifications
    where user_id = '00000000-0000-0000-0000-0000000009a1' and type = 'booking.cancelled'),
  0, 'Q1 (seated) ga bekor qilish xabari yozilmadi');

select pg_temp.act_as('00000000-0000-0000-0000-0000000009d1');
select ok(public.get_driver_queue() is null,
  'chiqqandan keyin get_driver_queue null');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000009a2');
select ok(public.get_active_booking() is null,
  'Q2 da faol band qolmadi');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000009d1');
select throws_ok(
  $$ select public.driver_leave_queue() $$,
  'PT404', 'NOT_FOUND', 'ikkinchi marta chiqish -> NOT_FOUND');

reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000009a3');
select throws_ok(
  $$ select public.book_seat('00000000-0000-0000-0000-0000000009f1', 1, 15,
       '33333333-0000-0000-0000-000000000003') $$,
  'PT409', 'ENTRY_NOT_BOOKABLE', 'chiqib ketgan mashinaga band qilib bo''lmaydi');

select is(
  jsonb_array_length(public.get_route_queue('00000000-0000-0000-0000-000000000971')->'items'),
  0, 'chiqib ketgan mashina navbat ro''yxatida yo''q');

reset role;
select * from finish();
rollback;