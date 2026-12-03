insert into public.notifications (user_id, type, payload)
values ('194339b1-f1a2-4bc1-a848-c5ee7b994723', 'booking.seated',
        '{"seats":1,"booking_id":"00000000-0000-0000-0000-000000000000","queue_entry_id":"00000000-0000-0000-0000-000000000000"}'::jsonb);

select type, status, attempts, sent_at from public.notifications order by created_at desc limit 5;
select id, status_code, error_msg from net._http_response order by id desc limit 5;