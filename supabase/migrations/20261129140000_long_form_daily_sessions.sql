-- Track when an unfinished multi-day task last had a timer session so its
-- daily slot can move forward immediately and remain correct after reload.
alter table public.tasks add column if not exists last_session_at timestamptz;
alter table public.tasks add column if not exists sessions_completed integer
  not null default 0 check (sessions_completed >= 0);

notify pgrst, 'reload schema';
