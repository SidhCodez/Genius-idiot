-- ============================================================
-- GENIUS IDIOT — SECURITY VERIFICATION (read-only)
-- Run this in the Supabase SQL editor before launch.
-- It changes nothing; it only reports the current state.
-- ============================================================

-- 1. RLS must be enabled on every public table.
--    Expected: goals, rest_days, tasks => rowsecurity = true
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- 2. Policies must exist and cover owner-only access.
--    Expected (at minimum):
--      goals      : goals_select_own, goals_insert_own, goals_update_own,
--                   goals_delete_own, goals_select_public
--      tasks      : tasks_all_own, tasks_select_public
--      rest_days  : rest_days_all_own
select tablename, policyname, roles, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 3. Anonymous clients must NOT have direct SELECT on base tables.
--    Expected: no rows for goals/tasks (rest_days has no anon policy anyway).
select table_name, privilege_type
from information_schema.role_table_grants
where grantee = 'anon'
  and table_schema = 'public'
order by table_name, privilege_type;

-- 4. SECURITY DEFINER functions must pin search_path.
--    Expected: get_public_roadmap and goal_is_public => prosecdef = true
--              and proconfig contains {search_path=pg_catalog}
select n.nspname as schema,
       p.proname as function,
       p.prosecdef as security_definer,
       p.proconfig as config
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;

-- 5. Confirm the public RPC returns only the safe projection.
--    (Run with a known public_id from your own account.)
-- select public.get_public_roadmap('<your-public-id>'::uuid);

-- 6. Optional: list tables that have RLS disabled (must be empty).
select tablename
from pg_tables
where schemaname = 'public'
  and rowsecurity = false;
