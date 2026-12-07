begin;
select plan(7);

-- ============================================================
-- (d) RLS detektori haqiqatan ishlashini isbotlaymiz.
-- 02_rls_coverage.test.sql dagi so'rovning o'zi: RLS'siz jadval bo'lsa bo'sh emas.
-- ============================================================
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r','p') and not c.relispartition
        and not c.relrowsecurity $$,
  'bazaviy holat: RLS yoqilmagan jadval yo''q');

create table public.zz_rls_probe (id int);
-- yangi jadvallarga RLS'ni avtomatik yoqadigan event trigger bo'lsa ham, qasddan o'chiramiz
alter table public.zz_rls_probe disable row level security;

select isnt_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r','p') and not c.relispartition
        and not c.relrowsecurity $$,
  'detektor: RLS yoqilmagan yangi jadvalni topadi (02 testi yiqilgan bo''lardi)');

alter table public.zz_rls_probe enable row level security;

select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind in ('r','p') and not c.relispartition
        and not c.relrowsecurity $$,
  'RLS yoqilgach detektor yana jim');

-- ============================================================
-- Ruxsatlar regressiyasi
-- ============================================================
select is(
  (select array_agg(p.proname::text order by p.proname)
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
      and has_function_privilege('anon', p.oid, 'execute')),
  array['get_route_queue']::text[],
  'anon public sxemada faqat get_route_queue ni chaqira oladi');

select is_empty(
  $$ select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'private' and p.proname not in ('my_role', 'is_admin')
        and has_function_privilege('authenticated', p.oid, 'execute') $$,
  'authenticated private yordamchilarini (my_role/is_admin dan tashqari) chaqira olmaydi');

select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
        and c.relname not in ('cities', 'stations', 'routes')
        and has_table_privilege('anon', c.oid, 'select') $$,
  'anon ommaviy ma''lumotnomalardan boshqa jadvalni o''qiy olmaydi');

select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
        and (has_table_privilege('authenticated', c.oid, 'insert')
          or has_table_privilege('authenticated', c.oid, 'delete')
          or has_table_privilege('authenticated', c.oid, 'truncate')
          or (c.relname <> 'profiles' and has_table_privilege('authenticated', c.oid, 'update'))) $$,
  'authenticated jadvallarga to''g''ridan-to''g''ri yoza olmaydi (profil ismi/tili bundan mustasno)');

select * from finish();
rollback;