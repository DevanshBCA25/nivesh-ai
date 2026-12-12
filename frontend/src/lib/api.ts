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
