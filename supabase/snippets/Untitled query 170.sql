select extname from pg_extension where extname in ('pg_net', 'pg_cron');
select * from cron.job where jobname = 'retry_notifications';