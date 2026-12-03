-- Lokal Vault sirlarini kiritadi (takror ishga tushirsa yangilaydi).
-- Ishlatish (qarang: scripts/setup-local.md):
--   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
--     -v notify_url="http://host.docker.internal:54321/functions/v1/notify" \
--     -v webhook_secret="$NOTIFY_WEBHOOK_SECRET" \
--     -f scripts/setup-local-vault.sql
-- DIQQAT: `supabase db reset` Vault'ni ham tozalaydi, qayta ishga tushiring.

delete from vault.secrets where name in ('notify_url', 'notify_webhook_secret');

select vault.create_secret(:'notify_url', 'notify_url', 'notify Edge Function manzili');
select vault.create_secret(:'webhook_secret', 'notify_webhook_secret', 'notify webhook siri');