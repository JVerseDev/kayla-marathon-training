-- The shared pet. Run once in the Supabase SQL editor, after 0003.
-- Two people share one "home". Everyone in a home can read its pets, care log and each other's
-- daily activity summary (workout done? miles, steps). Workout notes, heart rate, effort and mood
-- stay in workout_logs / checkins, which remain private to their owner.

create table if not exists public.homes (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  tz         text not null default 'America/Los_Angeles',
  started_on date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.home_members (
  user_id    uuid primary key references auth.users (id) on delete cascade, -- one home per person
  home_id    uuid not null references public.homes (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 24),
  joined_on  date not null,
  created_at timestamptz not null default now()
);
create index if not exists home_members_home on public.home_members (home_id);

create table if not exists public.pets (
  id             uuid primary key default gen_random_uuid(),
  home_id        uuid not null references public.homes (id) on delete cascade,
  species        text not null check (species in ('golden', 'capybara', 'alpaca', 'redpanda', 'otter', 'penguin', 'bunny')),
  name           text not null check (char_length(name) between 1 and 16),
  adopted_at     timestamptz not null default now(),
  adopted_on     date not null,
  departed_at    timestamptz,
  -- A copy of the app's calculation, for the reminder service only. The app never reads it back.
  stage          text not null default 'egg',
  evolve_ready   boolean not null default false,
  tummy_empty_at timestamptz,
  leaves_at      timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (id, home_id)
);
create unique index if not exists pets_one_living on public.pets (home_id) where departed_at is null;

-- Everything anyone does with the pet. Growth, meters and coins are worked out from this in the app.
create table if not exists public.pet_events (
  id         uuid primary key,
  home_id    uuid not null references public.homes (id) on delete cascade,
  pet_id     uuid not null,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('evolve', 'feed', 'pet', 'bath', 'play', 'buy', 'equip', 'gift', 'chest', 'sitter', 'cheer')),
  item       text check (item is null or char_length(item) <= 64),
  amount     integer check (amount is null or amount between 0 and 1000),
  at         timestamptz not null,
  day        date not null,
  created_at timestamptz not null default now(),
  foreign key (pet_id, home_id) references public.pets (id, home_id) on delete cascade
);
create index if not exists pet_events_home on public.pet_events (home_id, created_at);

-- One row per person per day: all that a housemate gets to see of someone's training.
create table if not exists public.activity_days (
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date         date not null,
  plan         text not null default 'none' check (plan in ('session', 'rest', 'none')),
  cat          text,
  result       text check (result is null or result in ('sprout', 'bloom', 'rainbow', 'clover')),
  miles        numeric(5, 2) not null default 0 check (miles >= 0),
  steps        integer not null default 0 check (steps between 0 and 100000),
  steps_source text check (steps_source is null or steps_source in ('manual', 'health')),
  done_at      timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, date)
);

drop trigger if exists pets_updated_at on public.pets;
create trigger pets_updated_at before update on public.pets
  for each row execute function public.set_updated_at();
drop trigger if exists activity_days_updated_at on public.activity_days;
create trigger activity_days_updated_at before update on public.activity_days
  for each row execute function public.set_updated_at();

-- Once a pet has left it stays gone, even if an old phone syncs late.
create or replace function public.pet_stays_departed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.departed_at is not null then new.departed_at = old.departed_at; end if;
  return new;
end $$;
drop trigger if exists pets_stay_departed on public.pets;
create trigger pets_stay_departed before update on public.pets
  for each row execute function public.pet_stays_departed();

/* ---------- who can see what ---------- */

-- security definer: these look past RLS, so the policies below don't call themselves in a loop.
create or replace function public.my_home() returns uuid
language sql stable security definer set search_path = '' as $$
  select home_id from public.home_members where user_id = (select auth.uid());
$$;
create or replace function public.is_home_mate(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.home_members me join public.home_members them using (home_id)
    where me.user_id = (select auth.uid()) and them.user_id = p_user);
$$;

alter table public.homes         enable row level security;
alter table public.home_members  enable row level security;
alter table public.pets          enable row level security;
alter table public.pet_events    enable row level security;
alter table public.activity_days enable row level security;

-- Homes and memberships are only created or changed through the functions below.
drop policy if exists "read my home" on public.homes;
create policy "read my home" on public.homes for select to authenticated using (id = (select public.my_home()));
drop policy if exists "read my home" on public.home_members;
create policy "read my home" on public.home_members for select to authenticated using (home_id = (select public.my_home()));

drop policy if exists "read our pets" on public.pets;
create policy "read our pets" on public.pets for select to authenticated using (home_id = (select public.my_home()));
drop policy if exists "adopt" on public.pets;
create policy "adopt" on public.pets for insert to authenticated with check (home_id = (select public.my_home()));
drop policy if exists "update our pets" on public.pets;
create policy "update our pets" on public.pets for update to authenticated
  using (home_id = (select public.my_home())) with check (home_id = (select public.my_home()));

-- Append-only in practice: updates are limited to your own rows, so a retried save is harmless.
drop policy if exists "read our events" on public.pet_events;
create policy "read our events" on public.pet_events for select to authenticated using (home_id = (select public.my_home()));
drop policy if exists "add my events" on public.pet_events;
create policy "add my events" on public.pet_events for insert to authenticated
  with check (user_id = (select auth.uid()) and home_id = (select public.my_home()));
drop policy if exists "retry my events" on public.pet_events;
create policy "retry my events" on public.pet_events for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and home_id = (select public.my_home()));

drop policy if exists "own rows" on public.activity_days;
create policy "own rows" on public.activity_days for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "read home mates" on public.activity_days;
create policy "read home mates" on public.activity_days for select to authenticated using (public.is_home_mate(user_id));

/* ---------- starting and joining a home ---------- */

create or replace function public.create_home(p_name text, p_tz text, p_day date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  h uuid;
  b bytea;
  c text;
  abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- no 0/O or 1/I
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select home_id into h from public.home_members where user_id = me;
  if h is not null then return h; end if;
  loop
    b := uuid_send(gen_random_uuid());
    c := '';
    for i in 0..5 loop c := c || substr(abc, (get_byte(b, i) & 31) + 1, 1); end loop;
    exit when not exists (select 1 from public.homes where code = c);
  end loop;
  insert into public.homes (code, tz, started_on)
    values (c, coalesce(nullif(p_tz, ''), 'America/Los_Angeles'), p_day) returning id into h;
  insert into public.home_members (user_id, home_id, name, joined_on) values (me, h, left(p_name, 24), p_day);
  return h;
end $$;

-- p_leave: give up a home you're alone in (and its pet) to move in with someone else.
create or replace function public.join_home(p_code text, p_name text, p_day date, p_leave boolean default false) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  h uuid;
  mine uuid;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  -- "for update" makes two people joining at the same moment take turns.
  select id into h from public.homes where code = upper(trim(p_code)) for update;
  if h is null then raise exception 'That code doesn''t match a pet. Check it and try again.'; end if;
  select home_id into mine from public.home_members where user_id = me;
  if mine = h then return h; end if;
  if (select count(*) from public.home_members where home_id = h) >= 2 then
    raise exception 'That pet already has two people looking after it.';
  end if;
  if mine is not null then
    if not p_leave or (select count(*) from public.home_members where home_id = mine) > 1 then
      raise exception 'You already have a pet.';
    end if;
    delete from public.homes where id = mine;
  end if;
  insert into public.home_members (user_id, home_id, name, joined_on) values (me, h, left(p_name, 24), p_day);
  return h;
end $$;

revoke all on function public.create_home(text, text, date), public.join_home(text, text, date, boolean),
  public.my_home(), public.is_home_mate(uuid) from public, anon;
grant execute on function public.create_home(text, text, date), public.join_home(text, text, date, boolean),
  public.my_home(), public.is_home_mate(uuid) to authenticated;
