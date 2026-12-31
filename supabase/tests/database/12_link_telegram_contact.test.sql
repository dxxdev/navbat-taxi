begin;
select plan(6);

-- 1. Muvaffaqiyatli bog'lash
select lives_ok(
  $$ select private.link_telegram_contact('998901234567'::text, 12345::bigint, 999111::bigint) $$,
  'service_role to''g''ri raqam va telegram user id bilan bog''lay oladi'
);

-- 2. Noto'g'ri telefon formati
select throws_ok(
  $$ select private.link_telegram_contact('12345'::text, 12345::bigint, 999222::bigint) $$,
  'INVALID_PHONE',
  'noto''g''ri telefon formati xato beradi'
);

-- 3. Boshqa telegram user ID bilan band qilingan raqamni boshqasi egallay olmasligi (PHONE_ALREADY_LINKED_TO_ANOTHER_USER)
select throws_ok(
  $$ select private.link_telegram_contact('998901234567'::text, 54321::bigint, 999333::bigint) $$,
  'PHONE_ALREADY_LINKED_TO_ANOTHER_USER',
  'boshqa foydalanuvchiga bog''langan raqamni egallab bo''lmaydi'
);

-- 4. Telegram user ID o'z raqamini yangilashi (boshqa raqamga o'tishi)
select lives_ok(
  $$ select private.link_telegram_contact('998909876543'::text, 12345::bigint, 999111::bigint) $$,
  'telegram user id o''z raqamini yangilay oladi'
);

-- 5. Anon va authenticated foydalanuvchilar bu RPC ni to'g'ridan-to'g'ri chaqira olmasligi
select is(
  has_function_privilege('anon', 'private.link_telegram_contact(text, bigint, bigint)', 'execute'),
  false,
  'anon role link_telegram_contact ni chaqira olmaydi'
);

select is(
  has_function_privilege('authenticated', 'private.link_telegram_contact(text, bigint, bigint)', 'execute'),
  false,
  'authenticated role link_telegram_contact ni chaqira olmaydi'
);

select * from finish();
rollback;
