-- Phone reminders. Run once in the Supabase SQL editor, after 0005.
-- The `nudge` Edge Function reads these (with the service role) and sends the notifications.

create table if not exists public.push_subscriptions (
  endpoint     text primary key check (endpoint ~ '^https://' and char_length(endpoint) < 1000),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh       text not null check (char_length(p256dh) < 200),
  auth         text not null check (char_length(auth) < 100),
  tz           text not null default 'America/Los_Angeles',
  -- Updated when the app is opened on this device. Three reminders without a visit pause them for a week.
  last_seen_at timestamptz not null default now(),
  created_at   timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "own rows" on public.push_subscriptions;
create policy "own rows" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- What was sent and when: keeps reminders to one a day and four a week. No policies: only the function uses it.
create table if not exists public.push_log (
  id      bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind    text not null,
  day     date not null,
  sent_at timestamptz not null default now()
);
create index if not exists push_log_user on public.push_log (user_id, sent_at desc);
alter table public.push_log enable row level security;
