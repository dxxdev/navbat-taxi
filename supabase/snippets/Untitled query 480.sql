select name, description, created_at
from vault.secrets
where name in ('notify_url', 'webhook_secret');