-- Developer notes ("updates") Kayla has already dismissed: ["2026-12-05-account-weather", …]
alter table public.profiles
  add column if not exists updates_seen jsonb not null default '[]'::jsonb;
