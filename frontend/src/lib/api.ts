import { useEffect, useState } from "react";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** GET paths that are safe to serve from the shared CDN cache (same answer for every visitor). */
const PROXY_PREFIXES = ["/markets/", "/stocks/", "/mf/", "/news", "/screener", "/quiz/questions"];
const CLIENT_TTL_MS = 20 * 60 * 1000; // market data changes once a day
const STORE_KEY = "nivesh.apicache.v1:";

type Entry = { t: number; v: unknown };
const memory = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();

function viaProxy(path: string): boolean {
  return typeof window !== "undefined" && PROXY_PREFIXES.some((p) => path.startsWith(p));
}

function readStore(path: string): Entry | undefined {
  try {
    const raw = typeof window !== "undefined" ? window.sessionStorage.getItem(STORE_KEY + path) : null;
    return raw ? (JSON.parse(raw) as Entry) : undefined;
  } catch {
    return undefined;
  }
}

function writeStore(path: string, e: Entry) {
  try {
    window.sessionStorage.setItem(STORE_KEY + path, JSON.stringify(e));
  } catch {
    /* storage full or blocked: memory cache still works */
  }
}

/** Cached copy already in memory (used for the first render, so revisits show data instantly). */
export function peek<T>(path: string): T | undefined {
  const e = memory.get(path);
  return e && Date.now() - e.t < CLIENT_TTL_MS ? (e.v as T) : undefined;
}

async function rawFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = !init?.method && viaProxy(path) ? `/api/x${path}` : `${BASE}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let msg = "Something went wrong. Please try again.";
    try {
      const body = await res.json();
      if (typeof body.detail === "string") msg = body.detail;
    } catch {}
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

/** Calls the API. GET answers are kept for 20 minutes in memory and in this browser tab, so moving
 *  between pages never asks the server for the same data twice. POSTs are never cached. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (init?.method && init.method !== "GET") return rawFetch<T>(path, init);
  const hit = peek<T>(path);
  if (hit !== undefined) return hit;
  const stored = readStore(path);
  if (stored && Date.now() - stored.t < CLIENT_TTL_MS) {
    memory.set(path, stored);
    return stored.v as T;
  }
  const running = inflight.get(path);
  if (running) return running as Promise<T>;
  const p = rawFetch<T>(path, init)
    .then((v) => {
      const e = { t: Date.now(), v };
      memory.set(path, e);
      if (memory.size > 300) memory.delete(memory.keys().next().value as string);
      writeStore(path, e);
      return v;
    })
    .finally(() => inflight.delete(path));
  inflight.set(path, p);
  return p;
}

/** Loads data in the background so the next page opens instantly. */
export function prefetch(paths: string[]) {
  for (const p of paths) api(p).catch(() => {});
}

/** React hook around `api` that shows cached data on the very first render. Pass null to skip. */
export function useApi<T>(path: string | null): { data: T | undefined; error: string | null; loading: boolean } {
  const [state, setState] = useState<{ path: string | null; data?: T; error?: string }>(() => ({
    path,
    data: path ? peek<T>(path) : undefined,
  }));
  useEffect(() => {
    if (!path) return;
    let live = true;
    api<T>(path)
      .then((d) => live && setState({ path, data: d }))
      .catch((e: Error) => live && setState({ path, error: e.message }));
    return () => {
      live = false;
    };
  }, [path]);
  const cur = state.path === path ? state : { path, data: path ? peek<T>(path) : undefined, error: undefined };
  return { data: cur.data, error: cur.error ?? null, loading: !!path && cur.data === undefined && !cur.error };
}

export type RiskLevel = "Low" | "Medium" | "High" | "Unknown";

export interface RangeStats {
  worst: number; p10: number; median: number; p90: number; best: number;
  samples: number; window_years: number;
}

export interface FundAnalysis {
  scheme_code: number;
  meta: { scheme_name?: string; fund_house?: string; scheme_category?: string; scheme_type?: string };
  latest_nav: number;
  latest_date: string;
  history_start: string;
  returns: { "1y": number | null; "3y": number | null; "5y": number | null };
  volatility_3y: number | null;
  max_drawdown: number | null;
  sharpe_3y: number | null;
  risk: { level: RiskLevel; score: number | null };
  rolling_range: RangeStats | null;
  expense_ratio: number | null;
  chart: { d: string; v: number }[];
  ai?: { source: string; text: string };
  disclaimer: string;
}

export interface SipResult {
  basis: "assumed" | "historical_rolling";
  invested: number;
  scenarios: Record<"worst" | "average" | "best", { annual_rate: number; value: number }>;
  goal?: { target: number; monthly_needed: Record<"worst" | "average" | "best", number> };
  range_stats?: RangeStats;
  scheme_name?: string;
  note?: string;
}

export interface Range52w { high: number; low: number; current: number; from_high: number; position: number }

export interface StockReport {
  symbol: string; name: string | null; isin: string | null; series: string;
  last_close: number; last_date: string; history_start: string;
  returns: { "1y": number | null; "3y": number | null; "5y": number | null };
  nifty_1y: number | null;
  volatility_1y: number | null; max_drawdown: number | null; beta_1y: number | null; sharpe_1y: number | null;
  range_52w: Range52w | null; avg_daily_turnover_90d: number | null;
  risk: { level: RiskLevel; score: number | null };
  positives: string[]; watch_points: string[]; data_note: string;
  chart: { d: string; v: number }[];
  daily?: DailyPoint[];
  ai?: { source: string; text: string };
  disclaimer: string;
}

export interface DailyPoint { d: string; v: number; n: number | null; vol: number | null }

export interface CompareRow {
  symbol: string; name: string | null;
  returns: { "1y": number | null; "3y": number | null; "5y": number | null };
  volatility_1y: number | null; max_drawdown: number | null; beta_1y: number | null; sharpe_1y: number | null;
  range_52w: Range52w | null; risk: { level: RiskLevel; score: number | null };
}

export interface CompareResult {
  stocks: CompareRow[]; chart: Record<string, number | string>[]; chart_note: string; disclaimer: string;
}

export interface NewsItem { title: string; url: string; source: string | null; published_at: string | null; image: string | null }
export interface NewsResult { topic: string; items: NewsItem[]; summary?: { source: string; text: string }; attribution: string }

export interface ScreenRow {
  symbol: string; name: string | null; series: string; as_of: string; last_close: number | null;
  ret_3m: number | null; ret_1y: number | null; volatility_1y: number | null; beta_1y: number | null;
  max_drawdown_1y: number | null; from_high: number | null; avg_turnover: number | null;
  risk_level: RiskLevel; risk_score: number | null;
}

export interface PortfolioHolding { kind: "stock" | "mf"; ref: string; qty: number; avg_price: number; label?: string }
export interface PortfolioRow {
  kind: "stock" | "mf"; ref: string; name: string; qty?: number; avg_price?: number; price?: number; price_date?: string;
  invested?: number; value?: number; pnl?: number; pnl_pct?: number; ret_1y?: number | null; volatility_1y?: number | null;
  weight?: number; error?: string;
}
export interface PortfolioResult {
  holdings: PortfolioRow[];
  totals: { invested: number; value: number; pnl: number; pnl_pct: number | null };
  allocation: Record<string, number>;
  risk: { volatility_1y: number | null; max_drawdown_1y: number | null; beta_1y: number | null; level: RiskLevel; score: number | null };
  chart: { d: string; v: number }[]; chart_note: string;
}

export interface Quote {
  symbol: string; name: string | null; series?: string; close: number | null; prev_close?: number | null;
  change: number | null; change_pct: number | null; high?: number | null; low?: number | null;
  volume?: number | null; turnover: number | null; date?: string;
  ret_1y?: number | null; from_high?: number | null; volatility_1y?: number | null; risk_level?: RiskLevel; error?: string;
}
export interface IndexMove { name: string; close: number; change: number | null; change_pct: number | null; date: string; chart?: { d: string; v: number }[] }
export interface MarketOverview {
  as_of: string | null; indices: IndexMove[]; sectors: IndexMove[];
  gainers: Quote[]; losers: Quote[]; most_active: Quote[]; at_52w_high: ScreenRow[];
  breadth: { advances: number; declines: number; unchanged: number }; note: string;
}

export type PeriodKey = "1d" | "1w" | "1m" | "3m" | "1y" | "3y" | "5y";
export interface IndexRow { name: string; close: number; returns: Record<PeriodKey, number | null> }
export interface IndicesResult { as_of: string | null; group: string; indices: IndexRow[]; note: string }
export interface EtfRow extends Quote { kind: string }
export interface FxRow { code: string; name: string; inr: number; change_1d: number | null; change_1m: number | null; change_1y: number | null }
export interface FxResult { as_of: string | null; rates: FxRow[]; usd_inr_chart: { d: string; v: number }[]; note: string }
