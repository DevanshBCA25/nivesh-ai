-- Table permissions for the Supabase API roles.
-- New Supabase projects no longer grant these automatically, so run this after schema.sql.
-- Safe to run again.

-- Reference data: everyone can read, only the server (service_role) can write
grant usage on schema public to anon, authenticated, service_role;
grant select on mf_schemes, mf_nav, stock_master, stock_eod, index_eod to anon, authenticated;
grant select, insert, update, delete on mf_schemes, mf_nav, stock_master, stock_eod, index_eod to service_role;

-- User data: logged-in users (row level security limits them to their own rows)
grant select, insert, update, delete on profiles, risk_profiles, watchlist, sip_plans to authenticated;
grant all on profiles, risk_profiles, watchlist, sip_plans to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
