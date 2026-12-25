-- The welcome guide, and more for the pet: stickers, room pieces, letters, real-life treats and the road to SF.
-- Run once in the Supabase SQL editor, after 0006 and before the site updates.
-- No new tables: the pet's part is saved as pet_events, which only the two people in a home can read.

-- Kinds used to be a fixed list. Now any short lowercase word is fine, so later additions need no migration.
-- The app ignores kinds it doesn't know.
alter table public.pet_events drop constraint if exists pet_events_kind_check;
alter table public.pet_events add constraint pet_events_kind_check check (kind ~ '^[a-z]{2,16}$');

-- The same for the animals: the list lives in the app (pig, panda and highland cow joined; otter and penguin left).
alter table public.pets drop constraint if exists pets_species_check;
alter table public.pets add constraint pets_species_check check (species ~ '^[a-z]{2,16}$');

-- Letters are up to 120 characters; leave some room.
alter table public.pet_events drop constraint if exists pet_events_item_check;
alter table public.pet_events add constraint pet_events_item_check check (item is null or char_length(item) <= 160);

-- For the reminder service only: the last stop on the road that nobody has looked at yet.
alter table public.pets add column if not exists arrived_at_stop text check (arrived_at_stop is null or char_length(arrived_at_stop) <= 40);

-- The welcome guide opens by itself once per person, on any phone, until they finish or skip it.
alter table public.profiles add column if not exists welcome_seen boolean not null default false;
