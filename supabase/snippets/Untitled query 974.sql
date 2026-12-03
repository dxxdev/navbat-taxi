select id, status_code, error_msg, content::text
from net._http_response order by id desc limit 5;

select type, status, attempts, sent_at
from public.notifications order by created_at desc limit 5;