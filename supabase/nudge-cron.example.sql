-- Starts the reminder service every 30 minutes. Run in the SQL editor after deploying `nudge`.
-- Fill in the two values first, and don't save the filled-in copy in this repo (it's public).
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('pet-nudge', '*/30 * * * *', $$
  select net.http_post(
    url := 'https://YOUR-PROJECT-REF.supabase.co/functions/v1/nudge',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-nudge-secret', 'YOUR-NUDGE-SECRET'),
    body := '{}'::jsonb
  );
$$);

-- To stop it:  select cron.unschedule('pet-nudge');
-- To see runs: select * from cron.job_run_details order by start_time desc limit 10;
