delete from vault.secrets
where name in ('notify_url', 'webhook_secret');

select vault.create_secret(
  'http://192.168.1.33:54321/functions/v1/notify',
  'notify_url',
  'notify Edge Function manzili'
);

select vault.create_secret(
  'cd5ee31fcb27e3a292fbc59a1d79ecbc44da4a3eaeaa027c249d090dcb0f8a82',
  'webhook_secret',
  'notify webhook siri'
);