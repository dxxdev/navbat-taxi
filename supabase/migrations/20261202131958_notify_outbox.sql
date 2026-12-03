-- 17-qism: notifications "outbox": INSERT -> pg_net -> Edge Function 'notify'.
-- Migratsiyada hech qanday sir yo'q: 'notify_url' va 'notify_webhook_secret' Vault'da turadi
-- (lokal: scripts/setup-local.md). Sirlar bo'lmasa xabar 'pending' qoladi.

-- ============================================================
-- Bildirishnoma turlari (mijozda: mobile/src/types/notifications.ts)
--   booking.new            -> haydovchiga   {booking_id, passenger_name, seats}
--   booking.cancelled      -> haydovchiga   {booking_id, passenger_name, seats}   (yo'lovchi bekor qildi)
--                          -> yo'lovchiga   {booking_id, reason}                  (reason: driver_left | driver_departed)
--   booking.expired        -> yo'lovchiga   {booking_id}
--   booking.expired_driver -> haydovchiga   {booking_id, seats}
--   booking.seated         -> yo'lovchiga   {booking_id, queue_entry_id, seats}
-- ============================================================
comment on column public.notifications.type is
  'booking.new | booking.cancelled | booking.expired | booking.expired_driver | booking.seated (mobile/src/types/notifications.ts)';
comment on column public.notifications.payload is
  'Turga qarab: qarang mobile/src/types/notifications.ts (NotificationPayloads)';

-- ============================================================
-- 1) pg_net (Supabase'da 'extensions' sxemasida; funksiyalari 'net' sxemasida)
-- ============================================================
create extension if not exists pg_net with schema extensions;

-- ============================================================
-- 2) private.send_notification(id): Vault sirlarini o'qib, notify'ni chaqiradi.
--    - Sirlar yo'q bo'lsa jim qaytadi (xabar 'pending' qoladi).
--    - Har qanday xato ogohlantirishga aylanadi: INSERT hech qachon buzilmaydi.
--    - net.http_post asinxron: so'rov tranzaksiya commit bo'lgach ketadi.
-- ============================================================
create or replace function private.send_notification(p_notification_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url    text;
  v_secret text;
begin
  select ds.decrypted_secret into v_url
  from vault.decrypted_secrets ds
  where ds.name = 'notify_url';

  select ds.decrypted_secret into v_secret
  from vault.decrypted_secrets ds
  where ds.name = 'notify_webhook_secret';

  if v_url is null or v_secret is null then
    return;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', v_secret
    ),
    body := jsonb_build_object('notification_id', p_notification_id),
    timeout_milliseconds := 5000
  );
exception when others then
  raise warning 'send_notification xatosi: %', sqlerrm;
end;
$$;

revoke execute on function private.send_notification(uuid) from public, anon, authenticated;

-- ============================================================
-- 3) Trigger: notifications INSERT'dan keyin
-- ============================================================
create or replace function private.dispatch_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.send_notification(new.id);
  return null; -- AFTER trigger
end;
$$;

revoke execute on function private.dispatch_notification() from public, anon, authenticated;

create trigger trg_notifications_dispatch
  after insert on public.notifications
  for each row execute function private.dispatch_notification();

-- ============================================================
-- 4) Qayta yuborish: 'pending', 1 daqiqadan eski, attempts < 5.
--    Funksiya o'zi attempts'ni egallaydi, shuning uchun takroriy chaqiruv xavfsiz.
-- ============================================================
create or replace function private.retry_notifications()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row   record;
  v_count int := 0;
begin
  for v_row in
    select n.id
    from public.notifications n
    where n.status = 'pending'
      and n.attempts < 5
      and n.created_at < now() - interval '1 minute'
    order by n.created_at
    limit 100
  loop
    perform private.send_notification(v_row.id);
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke execute on function private.retry_notifications() from public, anon, authenticated;

do $$
begin
  perform cron.schedule(
    'retry_notifications',
    '* * * * *',
    $job$select private.retry_notifications()$job$
  );
end;
$$;