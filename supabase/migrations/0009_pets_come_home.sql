-- Pets come home again (optional; the app works without it).
--
-- Since the Home update the app never marks a pet as gone: a pet that isn't fed for three days stays with a friend
-- and comes back with food and hugs. A phone that still has an older copy of the app open could, for a little while,
-- still write `departed_at`. From now on an update keeps whatever is saved there, so only a pet that left before
-- this update stays gone. The trigger from 0004 (`pets_stay_departed`) already calls this function.
-- Run it once in the Supabase SQL editor. Safe to run again.

create or replace function public.pet_stays_departed() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.departed_at = old.departed_at;
  return new;
end $$;
