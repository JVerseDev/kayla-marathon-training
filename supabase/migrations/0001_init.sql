-- Road to SF — Supabase schema. Run once in the Supabase SQL editor.
-- Every row belongs to the signed-in user; RLS limits each user to their own rows.

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Workout log: one row per day (replaces sfm27.log.v1)
create table if not exists public.workout_logs (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date       date not null,
  done       boolean,
  miles      numeric(5, 2) check (miles is null or miles >= 0),
  hr         smallint check (hr is null or hr between 40 and 220),
  rpe        smallint check (rpe is null or rpe between 1 and 10),
  notes      text,
  bonus      boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- Daily mood & energy (replaces sfm27.checkin.v1)
create table if not exists public.checkins (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date       date not null,
  mood       smallint check (mood is null or mood between 1 and 10),
  energy     smallint check (energy is null or energy between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- Per-user settings & garden memory (replaces sfm27.theme, sfm27.garden.seen.v1, sfm27.garden.bouquets.v1)
create table if not exists public.profiles (
  user_id       uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  theme         text check (theme is null or theme in ('light', 'dark')),
  garden_seen   jsonb not null default '{}'::jsonb,
  bouquets_seen jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists workout_logs_updated_at on public.workout_logs;
create trigger workout_logs_updated_at before update on public.workout_logs
  for each row execute function public.set_updated_at();
drop trigger if exists checkins_updated_at on public.checkins;
create trigger checkins_updated_at before update on public.checkins
  for each row execute function public.set_updated_at();
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create the profile row when a user signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row-level security: own rows only.
alter table public.workout_logs enable row level security;
alter table public.checkins     enable row level security;
alter table public.profiles     enable row level security;

do $$
declare t text;
begin
  foreach t in array array['workout_logs', 'checkins', 'profiles'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;
