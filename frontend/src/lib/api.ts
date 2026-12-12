const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let msg = "Kuch gadbad hui, thodi der baad try karein.";
    try {
      const body = await res.json();
      if (typeof body.detail === "string") msg = body.detail;
    } catch {}
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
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
  ai?: { source: string; text: string };
  disclaimer: string;
}

export interface CompareRow {
  symbol: string; name: string | null;
  returns: { "1y": number | null; "3y": number | null; "5y": number | null };
  volatility_1y: number | null; max_drawdown: number | null; beta_1y: number | null; sharpe_1y: number | null;
  range_52w: Range52w | null; risk: { level: RiskLevel; score: number | null };
}

export interface CompareResult {
  stocks: CompareRow[]; chart: Record<string, number | string>[]; chart_note: string; disclaimer: string;
}
