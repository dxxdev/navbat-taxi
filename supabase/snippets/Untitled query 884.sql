psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v notify_url="http://192.168.1.33:54321/functions/v1/notify" \
  -v webhook_secret="cd5ee31fcb27e3a292fbc59a1d79ecbc44da4a3eaeaa027c249d090dcb0f8a82" \
  -f scripts/setup-local-vault.sql
