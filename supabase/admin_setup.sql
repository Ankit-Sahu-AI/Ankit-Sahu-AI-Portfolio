-- admin_setup.sql
-- Optional verification & reference helper for Supabase Admin provisioning.
-- IMPORTANT:
-- 1. Never expose a public Sign-Up page in the frontend.
-- 2. In Supabase Dashboard -> Authentication -> Providers -> Email,
--    disable "Allow new users to sign up" (or manage users strictly via Dashboard)
--    after creating Ankit's admin account: ankitsahuupco@gmail.com.
-- 3. Verify that RLS is enabled on all portfolio tables:

select
  schemaname,
  tablename,
  rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('projects', 'reviews', 'contact_messages', 'site_settings')
order by tablename;
