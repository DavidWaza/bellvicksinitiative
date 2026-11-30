-- =================================================================================================
-- Table privileges. New Supabase projects no longer grant table access to the API roles by default
-- (found on the live project, 2026-11-30: only REFERENCES/TRIGGER/TRUNCATE were granted). So:
--   service_role   our server: full read/write (it bypasses RLS by design).
--   authenticated  staff: read/write, but EVERY row is still filtered by the RLS policies, so a
--                  signed-in non-staff user still sees and changes nothing.
--   anon           nothing (revoked in 20261130000200_security.sql and here again).
-- TRUNCATE ignores RLS, so it is taken away from `authenticated`. Future tables get the same.
-- =================================================================================================

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke truncate, trigger, references on all tables in schema public from authenticated;

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role, authenticated;
alter default privileges in schema public
  grant usage, select on sequences to service_role, authenticated;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
