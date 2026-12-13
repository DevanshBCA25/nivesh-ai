-- Run once in Supabase SQL Editor to add the v4 tables (screener + news). Safe to re-run.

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

alter table stock_metrics enable row level security;
alter table news_items   enable row level security;
drop policy if exists "public read metrics" on stock_metrics;
create policy "public read metrics" on stock_metrics for select using (true);
drop policy if exists "public read news" on news_items;
create policy "public read news" on news_items for select using (true);
grant select on stock_metrics, news_items to anon, authenticated;
grant select, insert, update, delete on stock_metrics, news_items to service_role;
