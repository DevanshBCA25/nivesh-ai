-- Nivesh AI schema. Run in Supabase SQL editor.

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

-- v3: NSE Bhavcopy EOD prices
create table if not exists stock_eod (
  symbol     text not null,
  series     text not null default 'EQ',
  trade_date date not null,
  open numeric, high numeric, low numeric, close numeric,
  volume bigint,
  primary key (symbol, series, trade_date)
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
alter table profiles     enable row level security;
alter table risk_profiles enable row level security;
alter table watchlist    enable row level security;
alter table sip_plans    enable row level security;

create policy "public read schemes" on mf_schemes for select using (true);
create policy "public read nav"     on mf_nav     for select using (true);
create policy "public read eod"     on stock_eod  for select using (true);
-- writes to reference tables only via service_role key (bypasses RLS)

create policy "own profile" on profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own risk profiles" on risk_profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own watchlist" on watchlist
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own sip plans" on sip_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
