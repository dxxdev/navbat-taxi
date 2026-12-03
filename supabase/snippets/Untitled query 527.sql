select private.send_notification(id)
from public.notifications
where status = 'pending';