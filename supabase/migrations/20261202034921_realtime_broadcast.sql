-- 16-qism: Realtime Broadcast (navbat va band o'zgarishlarini bir zumda yetkazish)

-- ============================================================
-- a) Ochiq route:<route_id> kanaliga "queue_changed" signali.
--    Payload'da maxfiy ma'lumot yo'q: mijoz signalni olgach RPC'dan qayta so'raydi.
--    Broadcast xatosi asosiy amalni buzmasligi uchun exception bloki ichida.
-- ============================================================
create or replace function private.broadcast_queue_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_route_id uuid;
begin
  if tg_table_name = 'queue_entries' then
    v_route_id := new.route_id;
  else
    -- bookings: route_id navbat yozuvi orqali topiladi
    select qe.route_id into v_route_id
    from public.queue_entries qe
    where qe.id = new.queue_entry_id;
  end if;

  if v_route_id is not null then
    begin
      perform realtime.send(
        jsonb_build_object('route_id', v_route_id, 'changed_at', now()),
        'queue_changed',
        'route:' || v_route_id::text,
        false  -- ochiq kanal (anon ham tinglaydi)
      );
    exception when others then
      raise warning 'realtime.send (queue_changed) xatosi: %', sqlerrm;
    end;
  end if;

  return null; -- AFTER trigger: qaytarilgan qiymat e'tiborga olinmaydi
end;
$$;

revoke execute on function private.broadcast_queue_changed() from public, anon, authenticated;

-- queue_entries: INSERT va faqat ko'rinadigan ustunlar o'zgargan UPDATE
-- (INSERT trigger'ida OLD yo'q, shuning uchun ikkita alohida trigger)
create trigger trg_queue_entries_broadcast_ins
  after insert on public.queue_entries
  for each row execute function private.broadcast_queue_changed();

create trigger trg_queue_entries_broadcast_upd
  after update on public.queue_entries
  for each row
  when (
    old.status         is distinct from new.status
    or old.seats_total    is distinct from new.seats_total
    or old.seats_occupied is distinct from new.seats_occupied
    or old.fare           is distinct from new.fare
  )
  execute function private.broadcast_queue_changed();

-- bookings: INSERT va status yoki seats o'zgargan UPDATE
create trigger trg_bookings_broadcast_ins
  after insert on public.bookings
  for each row execute function private.broadcast_queue_changed();

create trigger trg_bookings_broadcast_upd
  after update on public.bookings
  for each row
  when (
    old.status is distinct from new.status
    or old.seats is distinct from new.seats
  )
  execute function private.broadcast_queue_changed();

-- ============================================================
-- b) Yopiq user:<user_id> kanaliga shaxsiy hodisa (notifications INSERT)
--    Hodisa nomi = notification turi (booking.new, booking.seated, ...)
-- ============================================================
create or replace function private.broadcast_user_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform realtime.send(
      jsonb_build_object(
        'notification_id', new.id,
        'type',            new.type,
        'payload',         new.payload
      ),
      new.type,
      'user:' || new.user_id::text,
      true  -- yopiq kanal: realtime.messages siyosati tekshiriladi
    );
  exception when others then
    raise warning 'realtime.send (user event) xatosi: %', sqlerrm;
  end;

  return null;
end;
$$;

revoke execute on function private.broadcast_user_event() from public, anon, authenticated;

create trigger trg_notifications_broadcast
  after insert on public.notifications
  for each row execute function private.broadcast_user_event();

-- ============================================================
-- c) Yopiq kanal avtorizatsiyasi: foydalanuvchi faqat o'z 'user:<uid>'
--    mavzusini tinglay oladi. anon uchun siyosat yo'q, ya'ni yopiq.
--    INSERT siyosati yo'q, ya'ni mijoz yopiq kanalga yoza olmaydi.
-- ============================================================
create policy "user_topic_receive_own"
  on realtime.messages
  for select
  to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and (select realtime.topic()) = 'user:' || (select auth.uid())::text
  );