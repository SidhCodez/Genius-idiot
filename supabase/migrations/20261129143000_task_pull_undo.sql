-- Keep the planned date as the shift baseline while recording an explicit
-- one-day pull and the original queue position for undo.
alter table public.tasks add column if not exists pulled_date date;
alter table public.tasks add column if not exists pulled_from_order integer
  check (pulled_from_order is null or pulled_from_order >= 1);

notify pgrst, 'reload schema';
