-- Steps from Apple Health. Run once in the Supabase SQL editor, after 0004.
-- A web app can't read Apple Health, so an Apple Shortcut on the phone sends the day's steps here.
-- The Shortcut isn't signed in: it proves whose steps they are with a private key made in the app.
-- Only a hash of the key is stored. The key can do one thing: raise that person's step count.

create table if not exists public.step_keys (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  key_hash     text not null unique,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz
);
alter table public.step_keys enable row level security;
drop policy if exists "read my key" on public.step_keys;
create policy "read my key" on public.step_keys for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "remove my key" on public.step_keys;
create policy "remove my key" on public.step_keys for delete to authenticated using (user_id = (select auth.uid()));

-- Makes a new key (replacing the old one) and shows it this one time.
create or replace function public.new_step_key() returns text
language plpgsql security definer set search_path = '' as $$
declare
  k text := replace(gen_random_uuid()::text, '-', '');
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  insert into public.step_keys (user_id, key_hash) values (auth.uid(), encode(sha256(k::bytea), 'hex'))
    on conflict (user_id) do update set key_hash = excluded.key_hash, created_at = now(), last_used_at = null;
  return k;
end $$;

-- Called by the Shortcut. Steps only ever go up. Yesterday is sent too, to catch steps taken after the last sync.
-- Numbers arrive as text because Shortcuts may add commas or decimals. Returns a message for the Shortcut to show.
create or replace function public.ingest_steps(p_key text, p_today text, p_yesterday text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
  zone text;
  pet text;
  d date;
  n integer;
  v integer;
begin
  update public.step_keys set last_used_at = now()
    where key_hash = encode(sha256(coalesce(trim(p_key), '')::bytea), 'hex') returning user_id into who;
  if who is null then
    raise exception 'This Shortcut''s key is no longer valid. Make a new one in the Pet tab.' using errcode = '28000';
  end if;
  select h.tz, p.name into zone, pet
    from public.home_members m join public.homes h on h.id = m.home_id
    left join public.pets p on p.home_id = h.id and p.departed_at is null
    where m.user_id = who;
  d := (now() at time zone coalesce(zone, 'America/Los_Angeles'))::date;
  for i in 0..1 loop
    v := least(100000, round(coalesce(substring(replace(case i when 0 then p_today else p_yesterday end, ',', '') from '[0-9]+(?:\.[0-9]+)?'), '0')::numeric));
    if v > 0 then
      insert into public.activity_days (user_id, date, steps, steps_source) values (who, d - i, v, 'health')
        on conflict (user_id, date) do update
          set steps = greatest(public.activity_days.steps, excluded.steps), steps_source = 'health';
    end if;
    if i = 0 then n := v; end if;
  end loop;
  return to_char(n, 'FM999,999') || ' steps sent' || coalesce(' to ' || pet, '') || case when n >= 10000 then '. Goal met!' else '.' end;
end $$;

revoke all on function public.new_step_key(), public.ingest_steps(text, text, text) from public, anon;
grant execute on function public.new_step_key() to authenticated;
grant execute on function public.ingest_steps(text, text, text) to anon, authenticated;
