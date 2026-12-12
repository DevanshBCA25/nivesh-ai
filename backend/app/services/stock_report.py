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
            good.append(f"Pichhle 1 saal mein Nifty 50 se {_pct(diff)} zyada return ({_pct(r1)} vs {_pct(n1)}).")
        elif diff < -0.02:
            watch.append(f"Pichhle 1 saal mein Nifty 50 se {_pct(-diff)} kam return ({_pct(r1)} vs {_pct(n1)}).")
    if r3 is not None and r3 > 0.12:
        good.append(f"3 saal ka saalana return {_pct(r3)} raha.")
    elif r3 is not None and r3 < 0:
        watch.append(f"3 saal mein saalana {_pct(r3)}, yaani paisa ghata.")
    if b is not None:
        if b > 1.2:
            watch.append(f"Beta {b:.2f}: market 1% hile to ye lagbhag {b:.1f}% hilta hai (zyada jhatke).")
        elif b < 0.8:
            good.append(f"Beta {b:.2f}: market ke mukable kam hilta hai.")
    if mdd is not None and mdd < -0.5:
        watch.append(f"Ek baar peak se {_pct(abs(mdd))} tak gir chuka hai.")
    if rng and rng["from_high"] < -0.25:
        watch.append(f"52-week high se {_pct(abs(rng['from_high']))} neeche chal raha hai.")
    elif rng and rng["from_high"] > -0.05:
        good.append("52-week high ke paas chal raha hai.")
    if avg_turnover is not None:
        if avg_turnover < 1e7:
            watch.append("Roz ka trading kam hai (₹1 crore se kam), khareedna-bechna mushkil ho sakta hai.")
        elif avg_turnover > 1e9:
            good.append("Roz bahut trading hoti hai (₹100 crore+), liquidity achhi hai.")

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
        "data_note": "Price data NSE bhavcopy se, splits/bonus adjust kiye gaye. Company results (PE, profit) jaldi aayenge.",
    }
