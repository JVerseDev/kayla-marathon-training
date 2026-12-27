-- Safe to run any time in the Supabase SQL editor, after migrations 0004-0006.
-- Makes three pretend people, checks who can see and change what, then undoes everything.
-- Ends with "All pet checks passed", or stops with the check that failed.
begin;

create function pg_temp.be(who uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when who is null then '' else json_build_object('sub', who, 'role', 'authenticated')::text end, true);
end $$;
create function pg_temp.ok(pass boolean, what text) returns void language plpgsql as $$
begin
  if pass is not true then raise exception 'CHECK FAILED: %', what; end if;
end $$;
-- True when running the statement is refused or changes nothing.
create function pg_temp.blocked(stmt text) returns boolean language plpgsql as $$
declare n integer;
begin
  execute stmt;
  get diagnostics n = row_count;
  return n = 0;
exception when others then
  return true;
end $$;

do $$
declare
  a uuid := gen_random_uuid(); -- shares a pet with b
  b uuid := gen_random_uuid();
  x uuid := gen_random_uuid(); -- a stranger with their own account
  gone boolean;
  h uuid; hx uuid; c text; k text; msg text;
  p uuid := gen_random_uuid();
  today date := (now() at time zone 'America/Los_Angeles')::date;
begin
  insert into auth.users (id, email) values (a, a || '@example.com'), (b, b || '@example.com'), (x, x || '@example.com');
  execute 'set local role authenticated';

  -- a starts a home and adopts
  perform pg_temp.be(a);
  h := public.create_home('A', 'America/Los_Angeles', today);
  perform pg_temp.ok(h = public.create_home('A', 'America/Los_Angeles', today), 'starting a home twice gives the same home');
  select code into c from public.homes where id = h;
  insert into public.pets (id, home_id, species, name, adopted_on) values (p, h, 'capybara', 'Yuzu', today);
  perform pg_temp.ok(pg_temp.blocked(format('insert into public.pets (home_id, species, name, adopted_on) values (%L, ''bunny'', ''Two'', %L)', h, today)), 'only one living pet per home');
  insert into public.pet_events (id, home_id, pet_id, kind, at, day) values (gen_random_uuid(), h, p, 'pet', now(), today);
  insert into public.workout_logs (date, done, notes) values (today, true, 'private note');
  insert into public.activity_days (date, plan, result, miles) values (today, 'session', 'bloom', 5);

  -- the stranger sees and changes nothing
  perform pg_temp.be(x);
  perform pg_temp.ok((select count(*) from public.homes) = 0, 'stranger cannot read homes');
  perform pg_temp.ok((select count(*) from public.home_members) = 0, 'stranger cannot read members');
  perform pg_temp.ok((select count(*) from public.pets) = 0, 'stranger cannot read pets');
  perform pg_temp.ok((select count(*) from public.pet_events) = 0, 'stranger cannot read events');
  perform pg_temp.ok((select count(*) from public.activity_days) = 0, 'stranger cannot read activity');
  perform pg_temp.ok(pg_temp.blocked(format('update public.pets set name = ''Mine'' where id = %L', p)), 'stranger cannot rename the pet');
  perform pg_temp.ok(pg_temp.blocked(format('insert into public.pet_events (id, home_id, pet_id, kind, at, day) values (gen_random_uuid(), %L, %L, ''feed'', now(), %L)', h, p, today)), 'stranger cannot feed the pet');
  perform pg_temp.ok(pg_temp.blocked(format('insert into public.home_members (user_id, home_id, name, joined_on) values (%L, %L, ''X'', %L)', x, h, today)), 'stranger cannot add themselves');
  perform pg_temp.ok(pg_temp.blocked('select public.join_home(''AAAAAA'', ''X'', current_date)'), 'a wrong code does not work');

  -- b joins with the code
  perform pg_temp.be(b);
  perform pg_temp.ok(public.join_home(lower(c) || ' ', 'B', today) = h, 'the code works, in any case');
  perform pg_temp.ok((select count(*) from public.pets) = 1, 'housemate sees the pet');
  perform pg_temp.ok((select count(*) from public.pet_events) = 1, 'housemate sees events');
  perform pg_temp.ok((select miles from public.activity_days where user_id = a) = 5, 'housemate sees activity');
  perform pg_temp.ok((select count(*) from public.workout_logs) = 0, 'housemate cannot read workout notes');
  perform pg_temp.ok((select count(*) from public.checkins) = 0, 'housemate cannot read check-ins');
  perform pg_temp.ok(pg_temp.blocked(format('update public.activity_days set steps = 1 where user_id = %L', a)), 'housemate cannot change my activity');
  perform pg_temp.ok(pg_temp.blocked(format('insert into public.pet_events (id, home_id, pet_id, user_id, kind, at, day) values (gen_random_uuid(), %L, %L, %L, ''feed'', now(), %L)', h, p, a, today)), 'nobody can act as someone else');
  perform pg_temp.ok(pg_temp.blocked('delete from public.pet_events'), 'events cannot be deleted');
  update public.pets set name = 'Yuzu II' where id = p;
  perform pg_temp.ok((select name from public.pets where id = p) = 'Yuzu II', 'housemate can rename the pet');

  -- a full house stays closed; you can only move out of a home you are alone in, on purpose
  perform pg_temp.be(x);
  perform pg_temp.ok(pg_temp.blocked(format('select public.join_home(%L, ''X'', current_date)', c)), 'a third person cannot join');
  hx := public.create_home('X', 'America/Los_Angeles', today);
  perform pg_temp.be(b);
  perform pg_temp.ok(pg_temp.blocked(format('select public.join_home((select code from public.homes where id = %L), ''B'', current_date, true)', hx)), 'cannot leave a shared home');

  -- A pet that left stays gone. With 0009 an update can't make one leave either, so the first line changes nothing
  -- there; both ways, the second update must leave things as the first one did.
  update public.pets set departed_at = now() where id = p;
  gone := (select departed_at is not null from public.pets where id = p);
  update public.pets set departed_at = null where id = p;
  perform pg_temp.ok((select departed_at is not null from public.pets where id = p) = gone, 'a pet that left stays gone');

  -- steps from the Shortcut
  k := public.new_step_key();
  execute 'reset role';
  perform pg_temp.be(null);
  execute 'set local role anon';
  perform pg_temp.ok(pg_temp.blocked('select public.new_step_key()'), 'signed-out people cannot make keys');
  perform pg_temp.ok(pg_temp.blocked('select public.create_home(''Z'', '''', current_date)'), 'signed-out people cannot start homes');
  perform pg_temp.ok(pg_temp.blocked('select public.ingest_steps(''nope'', ''5000'')'), 'a wrong key does not work');
  msg := public.ingest_steps(k, '10,250.4', '3000');
  perform pg_temp.ok(msg like '10,250 steps sent%', 'the Shortcut gets a message back: ' || msg);
  perform public.ingest_steps(k, '4000');
  perform public.ingest_steps(k, '');
  execute 'reset role';
  execute 'set local role authenticated';
  perform pg_temp.be(b);
  perform pg_temp.ok((select steps from public.activity_days where user_id = b and date = today) = 10250, 'steps are saved and never go down');
  perform pg_temp.ok((select steps from public.activity_days where user_id = b and date = today - 1) = 3000, 'yesterday is filled in');
  perform pg_temp.ok((select count(*) from public.step_keys) = 1, 'I can see that I have a key');

  -- reminders
  insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/' || b, 'k', 'a');
  perform pg_temp.be(a);
  perform pg_temp.ok((select count(*) from public.push_subscriptions) = 0, 'housemate cannot read my phone''s address');
  perform pg_temp.ok((select count(*) from public.step_keys) = 0, 'housemate cannot see my key');
  perform pg_temp.ok((select count(*) from public.push_log) = 0, 'the reminder log is hidden');
  execute 'reset role';
end $$;

rollback;
select 'All pet checks passed' as result;
