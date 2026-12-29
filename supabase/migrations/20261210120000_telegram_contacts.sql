-- Telegram kontaktdarini saqlash jadvali (telefon raqam va Telegram chat_id bog'liqligi)
create table public.telegram_contacts (
  phone text primary key check (phone ~ '^998[0-9]{9}$'),
  chat_id bigint not null,
  telegram_user_id bigint not null unique,
  updated_at timestamptz not null default now()
);

-- RLS'ni yoqish
alter table public.telegram_contacts enable row level security;

-- Hech qanday policy yo'q, shuning uchun standart ravishda hech kim o'qiy olmaydi/yoza olmaydi
-- Ruxsatlarni tozalash va faqat service_role ga berish
revoke all on public.telegram_contacts from public, anon, authenticated;
grant select, insert, update, delete on public.telegram_contacts to service_role;
