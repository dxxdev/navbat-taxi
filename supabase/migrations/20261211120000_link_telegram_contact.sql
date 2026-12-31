-- Telegram kontaktini xavfsiz va atomar bog'lash RPC funksiyasi

create or replace function private.link_telegram_contact(
  p_phone text,
  p_chat_id bigint,
  p_telegram_user_id bigint
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Telefon raqami formatini tekshirish
  if p_phone !~ '^998[0-9]{9}$' then
    raise exception 'INVALID_PHONE';
  end if;

  -- Parallel so'rovlar uchun lock (FOR UPDATE)
  perform 1 from public.telegram_contacts
  where phone = p_phone or telegram_user_id = p_telegram_user_id
  for update;

  -- 1) Telefon raqami allaqachon boshqa telegram_user_id ga bog'langan bo'lsa - xato
  if exists (
    select 1 from public.telegram_contacts
    where phone = p_phone and telegram_user_id <> p_telegram_user_id
  ) then
    raise exception 'PHONE_ALREADY_LINKED_TO_ANOTHER_USER';
  end if;

  -- 2) Telegram user ID allaqachon boshqa phone raqamga bog'langan bo'lsa (raqam o'zgarishi)
  if exists (
    select 1 from public.telegram_contacts
    where telegram_user_id = p_telegram_user_id and phone <> p_phone
  ) then
    delete from public.telegram_contacts
    where telegram_user_id = p_telegram_user_id;
  end if;

  -- Upsert
  insert into public.telegram_contacts (phone, chat_id, telegram_user_id, updated_at)
  values (p_phone, p_chat_id, p_telegram_user_id, now())
  on conflict (phone) do update
  set chat_id = excluded.chat_id,
      telegram_user_id = excluded.telegram_user_id,
      updated_at = now();
end;
$$;

-- Ruxsatlar: faqat service_role chaqira oladi
revoke all on function private.link_telegram_contact(text, bigint, bigint) from public, anon, authenticated;
grant execute on function private.link_telegram_contact(text, bigint, bigint) to service_role;
