
-- Public RPC wrapper.
-- Asosiy xavfsiz operatsiya private schema ichida qoladi.

create or replace function public.link_telegram_contact(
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
  perform private.link_telegram_contact(
    p_phone,
    p_chat_id,
    p_telegram_user_id
  );
end;
$$;

-- RPC faqat service_role uchun ochiq.
revoke all on function public.link_telegram_contact(text, bigint, bigint)
  from public, anon, authenticated;

grant execute on function public.link_telegram_contact(text, bigint, bigint)
  to service_role;
