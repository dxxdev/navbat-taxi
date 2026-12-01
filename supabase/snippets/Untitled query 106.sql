select status, closed_at from public.bookings order by created_at desc limit 1;
select type, payload from public.notifications order by created_at desc limit 2;