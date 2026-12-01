-- pg_cron holatini ko'rish (Studio -> SQL Editor yoki psql, postgres roli).

-- 1) Vazifalar: jadval ('30 seconds' yoki zaxira '* * * * *') va faolligi
select jobid, jobname, schedule, command, active
  from cron.job
 order by jobid;

-- 2) Oxirgi 20 ta ishga tushish: status ('succeeded' / 'failed'), natija, davomiyligi
select d.runid, j.jobname, d.status, d.return_message,
       d.start_time, d.end_time, (d.end_time - d.start_time) as duration
  from cron.job_run_details d
  join cron.job j on j.jobid = d.jobid
 order by d.start_time desc
 limit 20;

-- 3) Faqat xatolar
-- select * from cron.job_run_details where status = 'failed' order by start_time desc limit 20;

-- 4) Qo'lda bir marta ishga tushirish (yopilgan bandlar sonini qaytaradi)
-- select private.expire_bookings();

-- 5) Vazifani o'chirish (kerak bo'lsa)
-- select cron.unschedule('expire_bookings');