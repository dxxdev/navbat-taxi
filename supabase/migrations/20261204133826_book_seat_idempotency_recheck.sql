-- 18-qism: book_seat — qulfdan keyin idempotentlikni qayta tekshirish.
-- Muammo: bir xil kalit bilan parallel chaqiruvlarning hammasi (b) tekshiruvdan
-- o'tib ketadi. Oxirgi bo'sh joyda g'olibdan keyingilar o'z bandini "joy yo'q"
-- deb rad etardi (SEATS_UNAVAILABLE). Endi qulfdan keyin yana tekshiriladi.
-- Boshqa mantiq o'zgarmagan.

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

  -- c2) QULFDAN KEYIN qayta tekshirish: parallel bir xil kalitli so'rov
  --     bizdan oldin band yaratib ulgurgan bo'lishi mumkin (READ COMMITTED'da
  --     har bir yangi operator qulf ochilgandan keyingi holatni ko'radi)
  select b.id into v_existing
  from public.bookings b
  where b.passenger_id = v_uid
    and b.idempotency_key = p_idempotency_key;

  if found then
    return private.booking_json(v_existing);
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

revoke execute on function public.book_seat(uuid, int, int, uuid) from public, anon;
grant  execute on function public.book_seat(uuid, int, int, uuid) to authenticated;