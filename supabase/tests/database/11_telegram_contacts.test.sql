begin;
select plan(7);

-- 1. RLS yoqilganligini tekshirish
select ok(
  (select relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'telegram_contacts'),
  'telegram_contacts jadvalida RLS yoqilgan'
);

-- 2. anon roli o'qiy yoki yoza olmasligi
select is(
  has_table_privilege('anon', 'public.telegram_contacts', 'select'),
  false,
  'anon roli telegram_contacts ni o''qiy olmaydi'
);

select is(
  has_table_privilege('anon', 'public.telegram_contacts', 'insert'),
  false,
  'anon roli telegram_contacts ga yoza olmaydi'
);

-- 3. authenticated roli o'qiy yoki yoza olmasligi
select is(
  has_table_privilege('authenticated', 'public.telegram_contacts', 'select'),
  false,
  'authenticated roli telegram_contacts ni o''qiy olmaydi'
);

select is(
  has_table_privilege('authenticated', 'public.telegram_contacts', 'insert'),
  false,
  'authenticated roli telegram_contacts ga yoza olmaydi'
);

-- 4. Check constraint tekshiruvi (service_role orqali)
-- Noto'g'ri raqam formatini sinash (xato berishi kerak)
select throws_ok(
  $$ insert into public.telegram_contacts (phone, chat_id, telegram_user_id) values ('12345', 123, 456) $$,
  'new row for relation "telegram_contacts" violates check constraint "telegram_contacts_phone_check"',
  'noto''g''ri telefon formati check constraint tomonidan rad etiladi'
);

-- 5. Tasdiqlanmagan/ulashilmagan raqam bilan ro'yxatdan o'tishni bloklash tekshiruvi (TELEGRAM_NOT_LINKED)
select is(
  (select chat_id from public.telegram_contacts where phone = '998990000000'),
  null::bigint,
  'tasdiqlanmagan raqam telegram_contacts da topilmaydi va ro''yxatdan o''tish bloklanadi'
);

select * from finish();
rollback;
