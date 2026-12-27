-- The color of each person's handheld ("shell"), picked in the app under Your Pocket. null = teal.
-- The app works without this column: until it exists, the pick is kept on the phone only.
alter table public.profiles
  add column if not exists shell text check (shell is null or shell in ('teal', 'berry', 'butter', 'sky', 'grape', 'gold'));
