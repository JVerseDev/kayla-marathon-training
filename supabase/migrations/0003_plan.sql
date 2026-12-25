-- Which training plan an account follows. Everyone keeps the SF plan unless changed by hand.
-- The app only reads this column; see src/lib/plan.ts → setPlan().
alter table public.profiles
  add column if not exists plan text not null default 'sf27' check (plan in ('sf27', 'napa27'));
