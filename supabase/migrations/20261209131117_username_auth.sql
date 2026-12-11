-- Username orqali ro'yxatdan o'tish.
-- Auth ichida username ichki email (username@navbattaxi.uz) sifatida saqlanadi,
-- profiles.username esa ilova uchun ko'rinadigan nom.

alter table public.profiles add column username text;

alter table public.profiles
  add constraint ck_profiles_username
  check (username is null or username ~ '^[a-z0-9_]{3,20}$');

-- Katta-kichik harf farqi yo'q: username doim kichik harfda saqlanadi
create unique index uq_profiles_username on public.profiles (username);

-- Yangi Auth foydalanuvchisi uchun profil: username metadata'dan olinadi (role = null)
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, phone, username)
  values (
    new.id,
    new.phone,
    nullif(lower(btrim(new.raw_user_meta_data->>'username')), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;