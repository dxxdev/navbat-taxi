-- 12-qism: yo'lovchi RPC'lari (navbatni ko'rish, band qilish, bekor qilish)

-- ============================================================
-- 1) private.booking_json: band + navbat yozuvi + mashina + haydovchi
-- ============================================================
create or replace function private.booking_json(p_booking_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  select jsonb_build_object(
    'booking_id',    b.id,
    'status',        b.status,
    'seats',         b.seats,
    'fare_per_seat', b.fare_per_seat,
    'total_fare',    b.seats * b.fare_per_seat,
    'wait_minutes',  b.wait_minutes,
    'expires_at',    b.expires_at,
    'seconds_left',  greatest(0, floor(extract(epoch from (b.expires_at - now()))))::int,
    -- navbatdagi o'rin faqat yozuv 'active' bo'lganda hisoblanadi
    'queue_position', pos.p,
    'entry', jsonb_build_object(
      'entry_id', qe.id,
      'route_id', qe.route_id,
      'status',   qe.status
    ),
    'vehicle', jsonb_build_object(
      'model',        v.model,
      'color',        v.color,
      'plate_number', v.plate_number
    ),
    'driver', jsonb_build_object(
      'name',  dp.full_name,
      'phone', dp.phone
    )
  )
  into v_result
  from public.bookings b
  join public.queue_entries qe on qe.id = b.queue_entry_id
  join public.vehicles v on v.id = qe.vehicle_id
  left join public.profiles dp on dp.id = qe.driver_id
  left join lateral (
    select count(*)::int as p
    from public.queue_entries x
    where x.route_id = qe.route_id
      and x.status = 'active'
      and (x.joined_at, x.id) <= (qe.joined_at, qe.id)
  ) pos on qe.status = 'active'
  where b.id = p_booking_id;

  return v_result; -- band topilmasa null
end;
$$;

-- ============================================================
-- 2) public.get_route_queue: OCHIQ (anon + authenticated)
-- ============================================================
create or replace function public.get_route_queue(p_route_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_items  jsonb;
  v_logged boolean := auth.uid() is not null;
begin
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'entry_id',       q.id,
        'queue_position', q.queue_position,
        'status', case
                    when f.free = 0 then 'full'
                    when q.seats_occupied > 0 or bk.booked > 0 then 'boarding'
                    else 'waiting'
                  end,
        'vehicle', jsonb_build_object(
          'model',        v.model,
          'color',        v.color,
          'plate_number', v.plate_number
        ),
        'driver', jsonb_build_object(
          'name',   p.full_name,
          -- telefon faqat kirgan foydalanuvchiga beriladi
          'phone',  case when v_logged then p.phone else null end,
          'rating', null
        ),
        'seats', jsonb_build_object(
          'total',  q.seats_total,
          'seated', q.seats_occupied,
          'booked', bk.booked,
          'free',   f.free
        ),
        'fare', q.fare
      )
      order by q.queue_position
    ),
    '[]'::jsonb
  )
  into v_items
  from (
    select qe.id, qe.vehicle_id, qe.driver_id, qe.seats_total,
           qe.seats_occupied, qe.fare,
           row_number() over (order by qe.joined_at, qe.id) as queue_position
    from public.queue_entries qe
    where qe.route_id = p_route_id
      and qe.status = 'active'
  ) q
  join public.vehicles v on v.id = q.vehicle_id
  left join public.profiles p on p.id = q.driver_id
  cross join lateral (
    select coalesce(sum(b.seats), 0)::int as booked
    from public.bookings b
    where b.queue_entry_id = q.id
      and b.status = 'active'
      and b.expires_at > now()      -- muddati o'tgan band hisobga olinmaydi
  ) bk
  cross join lateral (
    select greatest(q.seats_total - q.seats_occupied - bk.booked, 0) as free
  ) f;

  return jsonb_build_object(
    'route_id',   p_route_id,
    'updated_at', now(),
    'items',      v_items
  );
end;
$$;

-- ============================================================
-- 3) public.book_seat
-- ============================================================
create or replace function public.book_seat(
  p_queue_entry_id  uuid,
  p_seats           int,
  p_wait_minutes    int,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_role       text;
  v_name       text;
  v_entry      public.queue_entries%rowtype;
  v_existing   uuid;
  v_max_seats  int;
  v_wait_opts  jsonb;
  v_free       int;
  v_booking_id uuid;
begin
  -- a) autentifikatsiya va rol
  if v_uid is null then
    raise exception using errcode = 'PT401', message = 'UNAUTHENTICATED';
  end if;

  select p.role, p.full_name into v_role, v_name
  from public.profiles p
  where p.id = v_uid;

  if v_role is distinct from 'passenger' then
    raise exception using errcode = 'PT403', message = 'FORBIDDEN';
  end if;

  -- b) idempotentlik: avvalgi natijani qaytarish
  select b.id into v_existing
  from public.bookings b
  where b.passenger_id = v_uid
    and b.idempotency_key = p_idempotency_key;

  if found then
    return private.booking_json(v_existing);
  end if;

  -- c) navbat yozuvini bloklash (qulf tartibi: avval queue_entries)
  select * into v_entry
  from public.queue_entries qe
  where qe.id = p_queue_entry_id
  for update;

  if not found then
    raise exception using errcode = 'PT404', message = 'NOT_FOUND';
  end if;

  if v_entry.status <> 'active' then
    raise exception using errcode = 'PT409', message = 'ENTRY_NOT_BOOKABLE';
  end if;

  -- d) kiruvchi qiymatlarni tekshirish
  select (s.value #>> '{}')::int into v_max_seats
  from public.settings s where s.key = 'booking.max_seats';

  if p_seats is null or p_seats < 1 or p_seats > coalesce(v_max_seats, 4) then
    raise exception using errcode = 'PT422', message = 'SEATS_INVALID';
  end if;

  select s.value into v_wait_opts
  from public.settings s where s.key = 'booking.wait_options_min';

  if p_wait_minutes is null
     or not coalesce(v_wait_opts @> to_jsonb(p_wait_minutes), false) then
    raise exception using errcode = 'PT422', message = 'WAIT_TIME_NOT_ALLOWED';
  end if;

  -- e) yo'lovchining muddati o'tgan, lekin yopilmagan bandini yopish
  update public.bookings b
  set status = 'expired',
      closed_at = now()
  where b.passenger_id = v_uid
    and b.status = 'active'
    and b.expires_at <= now();

  -- f) bo'sh joyni tekshirish
  v_free := private.seats_free(p_queue_entry_id);

  if v_free < p_seats then
    raise exception using
      errcode = 'PT409',
      message = 'SEATS_UNAVAILABLE',
      detail  = format('requested=%s free=%s', p_seats, v_free);
  end if;

  -- g) band yaratish
  begin
    insert into public.bookings (
      passenger_id, queue_entry_id, seats, fare_per_seat, status,
      wait_minutes, expires_at, idempotency_key
    )
    values (
      v_uid, p_queue_entry_id, p_seats, v_entry.fare, 'active',
      p_wait_minutes, now() + make_interval(mins => p_wait_minutes), p_idempotency_key
    )
    returning id into v_booking_id;
  exception when unique_violation then
    -- bir vaqtdagi takror so'rov (bir xil kalit) bo'lsa, avvalgi bandni qaytaramiz
    select b.id into v_existing
    from public.bookings b
    where b.passenger_id = v_uid
      and b.idempotency_key = p_idempotency_key;

    if found then
      return private.booking_json(v_existing);
    end if;

    raise exception using errcode = 'PT409', message = 'ALREADY_HAS_ACTIVE_BOOKING';
  end;

  -- h) haydovchiga xabar
  insert into public.notifications (user_id, type, payload)
  values (
    v_entry.driver_id,
    'booking.new',
    jsonb_build_object(
      'booking_id',     v_booking_id,
      'passenger_name', v_name,
      'seats',          p_seats
    )
  );

  -- i) natija
  return private.booking_json(v_booking_id);
end;
$$;

-- ============================================================
-- 4) public.get_active_booking
-- ============================================================
create or replace function public.get_active_booking()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_role text;
  v_id   uuid;
begin
  if v_uid is null then
    raise exception using errcode = 'PT401', message = 'UNAUTHENTICATED';
  end if;

  select p.role into v_role from public.profiles p where p.id = v_uid;
  if v_role is distinct from 'passenger' then
    raise exception using errcode = 'PT403', message = 'FORBIDDEN';
  end if;

  select b.id into v_id
  from public.bookings b
  where b.passenger_id = v_uid
    and b.status = 'active'
    and b.expires_at > now()
  limit 1;

  if v_id is null then
    return null;
  end if;

  return private.booking_json(v_id);
end;
$$;

-- ============================================================
-- 5) public.cancel_booking
-- ============================================================
create or replace function public.cancel_booking(p_booking_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_role     text;
  v_name     text;
  v_entry_id uuid;
  v_entry    public.queue_entries%rowtype;
  v_booking  public.bookings%rowtype;
begin
  if v_uid is null then
    raise exception using errcode = 'PT401', message = 'UNAUTHENTICATED';
  end if;

  select p.role, p.full_name into v_role, v_name
  from public.profiles p where p.id = v_uid;

  if v_role is distinct from 'passenger' then
    raise exception using errcode = 'PT403', message = 'FORBIDDEN';
  end if;

  -- qaysi navbat yozuvini bloklashni bilish uchun (qulfsiz o'qish)
  select b.queue_entry_id into v_entry_id
  from public.bookings b
  where b.id = p_booking_id
    and b.passenger_id = v_uid;

  if not found then
    raise exception using errcode = 'PT404', message = 'NOT_FOUND';
  end if;

  -- qulf tartibi: avval navbat yozuvi
  select * into v_entry
  from public.queue_entries qe
  where qe.id = v_entry_id
  for update;

  -- keyin band; holatni qulfdan keyin qayta tekshiramiz
  select * into v_booking
  from public.bookings b
  where b.id = p_booking_id
    and b.passenger_id = v_uid
    and b.status = 'active'
    and b.expires_at > now()
  for update;

  if not found then
    raise exception using errcode = 'PT404', message = 'NOT_FOUND';
  end if;

  update public.bookings
  set status = 'cancelled',
      cancel_reason = 'passenger',
      closed_at = now()
  where id = v_booking.id;

  insert into public.notifications (user_id, type, payload)
  values (
    v_entry.driver_id,
    'booking.cancelled',
    jsonb_build_object(
      'booking_id',     v_booking.id,
      'passenger_name', v_name,
      'seats',          v_booking.seats
    )
  );

  return private.booking_json(v_booking.id);
end;
$$;

-- ============================================================
-- 6) Grant / revoke
-- ============================================================
revoke execute on function private.booking_json(uuid)
  from public, anon, authenticated;

revoke execute on function public.get_route_queue(uuid) from public;
grant  execute on function public.get_route_queue(uuid) to anon, authenticated;

revoke execute on function public.book_seat(uuid, int, int, uuid) from public, anon;
grant  execute on function public.book_seat(uuid, int, int, uuid) to authenticated;

revoke execute on function public.get_active_booking() from public, anon;
grant  execute on function public.get_active_booking() to authenticated;

revoke execute on function public.cancel_booking(uuid) from public, anon;
grant  execute on function public.cancel_booking(uuid) to authenticated;