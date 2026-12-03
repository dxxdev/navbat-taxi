select name, left(decrypted_secret, 40) as value
from vault.decrypted_secrets
where name in ('http://192.168.1.33:54321/functions/v1/n', 'notify_webhook_secret');