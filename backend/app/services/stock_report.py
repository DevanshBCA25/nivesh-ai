"""Build a stock 'health report' from our own EOD database. Descriptive only, no calls to action."""
from __future__ import annotations

import pandas as pd

from app.config import get_settings
from app.services import metrics


def _pct(x: float | None) -> str:
    return "N/A" if x is None else f"{x * 100:.1f}%"


def build_report(adj_close: pd.Series, raw: pd.DataFrame, index: pd.Series) -> dict:
    rf = get_settings().risk_free_rate
    r1 = metrics.point_to_point_cagr(adj_close, 1)
    r3 = metrics.point_to_point_cagr(adj_close, 3)
    r5 = metrics.point_to_point_cagr(adj_close, 5)
    vol = metrics.annual_volatility(adj_close, 1)
    mdd = metrics.max_drawdown(adj_close)
    b = metrics.beta(adj_close, index, 1) if not index.empty else None
    n1 = metrics.point_to_point_cagr(index, 1) if not index.empty else None
    rng = metrics.range_52w(adj_close)
    last90 = raw[raw.index >= raw.index[-1] - pd.Timedelta(days=90)] if len(raw) else raw
    avg_turnover = float(last90["turnover"].mean()) if "turnover" in last90 and last90["turnover"].notna().any() else None

    good, watch = [], []
    if r1 is not None and n1 is not None:
        diff = r1 - n1
        if diff > 0.02:
            good.append(f"Beat the Nifty 50 by {_pct(diff)} over the last year ({_pct(r1)} vs {_pct(n1)}).")
        elif diff < -0.02:
            watch.append(f"Trailed the Nifty 50 by {_pct(-diff)} over the last year ({_pct(r1)} vs {_pct(n1)}).")
    if r3 is not None and r3 > 0.12:
        good.append(f"Returned {_pct(r3)} a year over 3 years.")
    elif r3 is not None and r3 < 0:
        watch.append(f"Lost money over 3 years ({_pct(r3)} a year).")
    if b is not None:
        if b > 1.2:
            watch.append(f"Beta {b:.2f}: moves about {b:.1f}% when the market moves 1% (bigger swings).")
        elif b < 0.8:
            good.append(f"Beta {b:.2f}: moves less than the market.")
    if mdd is not None and mdd < -0.5:
        watch.append(f"Has fallen {_pct(abs(mdd))} from a peak at one point.")
    if rng and rng["from_high"] < -0.25:
        watch.append(f"Trading {_pct(abs(rng['from_high']))} below its 52-week high.")
    elif rng and rng["from_high"] > -0.05:
        good.append("Trading close to its 52-week high.")
    if avg_turnover is not None:
        if avg_turnover < 1e7:
            watch.append("Low daily trading (under ₹1 crore), so orders may be harder to fill.")
        elif avg_turnover > 1e9:
            good.append("Heavily traded (₹100 crore+ a day), so liquidity is high.")

    return {
        "returns": {"1y": r1, "3y": r3, "5y": r5},
        "nifty_1y": n1,
        "volatility_1y": vol,
        "max_drawdown": mdd,
        "beta_1y": b,
        "sharpe_1y": metrics.sharpe_ratio(r1, vol, rf),
        "range_52w": rng,
        "avg_daily_turnover_90d": avg_turnover,
        "risk": metrics.stock_risk_level(vol, mdd, b),
        "positives": good,
        "watch_points": watch,
        "data_note": "Prices from NSE bhavcopy, adjusted for splits and bonus issues. Company fundamentals (P/E, profit) coming soon.",
    }
