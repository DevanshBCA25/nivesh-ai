-- Nivesh AI schema. Run in Supabase SQL editor.
-- Safe to run again after updates (every statement is idempotent).

-- ---------- reference data (filled by the daily job, readable by everyone) ----------
create table if not exists mf_schemes (
  scheme_code   integer primary key,
  scheme_name   text not null,
  amc           text,
  category      text,
  isin_growth   text,
  isin_reinvest text,
  expense_ratio numeric,          -- from AMFI TER data (v2)
  updated_at    timestamptz default now()
);

create table if not exists mf_nav (
  scheme_code integer references mf_schemes(scheme_code) on delete cascade,
  nav_date    date not null,
  nav         numeric not null,
  primary key (scheme_code, nav_date)
);
create index if not exists mf_nav_date_idx on mf_nav (nav_date);

-- v3: NSE Bhavcopy EOD prices (own stock database)
create table if not exists stock_master (
  symbol    text primary key,
  name      text,
  isin      text,
  series    text,
  last_date date
);

create table if not exists stock_eod (
  symbol     text not null,
  series     text not null default 'EQ',
  trade_date date not null,
  open numeric, high numeric, low numeric, close numeric,
  prev_close numeric,              -- NSE adjusted previous close, used to detect splits/bonus
  volume     bigint,
  turnover   numeric,
  primary key (symbol, series, trade_date)
);
-- for databases created before v3
alter table stock_eod add column if not exists prev_close numeric;
alter table stock_eod add column if not exists turnover numeric;
create index if not exists stock_eod_date_idx on stock_eod (trade_date);

create table if not exists index_eod (
  index_name text not null,
  trade_date date not null,
  close      numeric not null,
  primary key (index_name, trade_date)
);

-- v4: screener metrics (recomputed daily) and news headlines
create table if not exists stock_metrics (
  symbol text primary key,
  name text, series text, as_of date, last_close numeric,
  ret_3m numeric, ret_1y numeric, volatility_1y numeric, beta_1y numeric,
  max_drawdown_1y numeric, from_high numeric, avg_turnover numeric,
  risk_level text, risk_score integer
);

create table if not exists news_items (
  topic        text not null,      -- 'market' or an NSE symbol
  url          text not null,
  title        text not null,
  source       text,
  published_at timestamptz,
  image        text,
  primary key (topic, url)
);

-- ---------- user data (each user sees only their own rows) ----------
create table if not exists profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at   timestamptz default now()
);

create table if not exists risk_profiles (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  answers    jsonb not null,
  score      integer not null,
  profile    text not null check (profile in ('Conservative','Moderate','Aggressive')),
  created_at timestamptz default now()
);

create table if not exists watchlist (
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('mf','stock')),
  ref        text not null,       -- scheme_code or NSE symbol
  added_at   timestamptz default now(),
  primary key (user_id, kind, ref)
);

create table if not exists sip_plans (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  scheme_code integer,
  monthly    numeric not null,
  years      integer not null,
  step_up    numeric default 0,
  target     numeric,
  created_at timestamptz default now()
);

-- ---------- Row Level Security ----------
alter table mf_schemes   enable row level security;
alter table mf_nav       enable row level security;
alter table stock_eod    enable row level security;
alter table stock_master enable row level security;
alter table index_eod    enable row level security;
alter table stock_metrics enable row level security;
alter table news_items   enable row level security;
alter table profiles     enable row level security;
alter table risk_profiles enable row level security;
alter table watchlist    enable row level security;
alter table sip_plans    enable row level security;

drop policy if exists "public read schemes" on mf_schemes;
create policy "public read schemes" on mf_schemes for select using (true);
drop policy if exists "public read nav" on mf_nav;
create policy "public read nav" on mf_nav     for select using (true);
drop policy if exists "public read eod" on stock_eod;
create policy "public read eod" on stock_eod  for select using (true);
drop policy if exists "public read stocks" on stock_master;
create policy "public read stocks" on stock_master for select using (true);
drop policy if exists "public read metrics" on stock_metrics;
create policy "public read metrics" on stock_metrics for select using (true);
drop policy if exists "public read news" on news_items;
create policy "public read news" on news_items for select using (true);
drop policy if exists "public read index" on index_eod;
create policy "public read index" on index_eod  for select using (true);
-- writes to reference tables only via service_role key (bypasses RLS)

drop policy if exists "own profile" on profiles;
create policy "own profile" on profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "own risk profiles" on risk_profiles;
create policy "own risk profiles" on risk_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own watchlist" on watchlist;
create policy "own watchlist" on watchlist
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own sip plans" on sip_plans;
create policy "own sip plans" on sip_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- API permissions (same as grants.sql) ----------

-- Reference data: everyone can read, only the server (service_role) can write
grant usage on schema public to anon, authenticated, service_role;
grant select on mf_schemes, mf_nav, stock_master, stock_eod, index_eod, stock_metrics, news_items to anon, authenticated;
grant select, insert, update, delete on mf_schemes, mf_nav, stock_master, stock_eod, index_eod, stock_metrics, news_items to service_role;

-- User data: logged-in users (row level security limits them to their own rows)
grant select, insert, update, delete on profiles, risk_profiles, watchlist, sip_plans to authenticated;
grant all on profiles, risk_profiles, watchlist, sip_plans to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
