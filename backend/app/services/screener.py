"""Pre-computed per-stock metrics for the screener (refreshed daily by scripts/compute_metrics.py)."""
from __future__ import annotations

import math
from datetime import date

import pandas as pd

from app.services import metrics


def _f(x):
    return None if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))) else float(x)


def compute_all(eod: pd.DataFrame, index: pd.Series, names: dict[str, tuple[str | None, str]]) -> list[dict]:
    """eod: columns symbol, trade_date, close, prev_close, turnover (about 13 months)."""
    out = []
    if eod.empty:
        return out
    eod = eod.copy()
    eod["trade_date"] = pd.to_datetime(eod["trade_date"])
    last_day = eod["trade_date"].max()
    for sym, g in eod.groupby("symbol", sort=False):
        g = g.set_index("trade_date").sort_index()
        if len(g) < 40 or g.index[-1] < last_day - pd.Timedelta(days=10):
            continue  # too little data, or no longer trading
        adj = metrics.adjust_for_corporate_actions(g["close"].astype(float), g["prev_close"].astype(float))
        one_year = adj[adj.index >= adj.index[-1] - pd.Timedelta(days=365)]
        vol = metrics.annual_volatility(adj, 1)
        mdd = metrics.max_drawdown(one_year)
        b = metrics.beta(adj, index, 1) if not index.empty else None
        rng = metrics.range_52w(adj)
        risk = metrics.stock_risk_level(vol, mdd, b)
        turnover = pd.to_numeric(g["turnover"], errors="coerce")
        recent = turnover[turnover.index >= g.index[-1] - pd.Timedelta(days=90)]
        name, series = names.get(sym, (None, "EQ"))
        out.append({
            "symbol": sym, "name": name, "series": series,
            "as_of": g.index[-1].date().isoformat(),
            "last_close": _f(g["close"].iloc[-1]),
            "ret_3m": _f(metrics.point_to_point_cagr(adj, 0.25)),
            "ret_1y": _f(metrics.point_to_point_cagr(adj, 1)),
            "volatility_1y": _f(vol),
            "beta_1y": _f(b),
            "max_drawdown_1y": _f(mdd),
            "from_high": _f(rng["from_high"]) if rng else None,
            "avg_turnover": _f(recent.mean()) if recent.notna().any() else None,
            "risk_level": risk["level"],
            "risk_score": risk["score"],
        })
    return out


def start_date(today: date | None = None, days: int = 400) -> str:
    today = today or date.today()
    return (pd.Timestamp(today) - pd.Timedelta(days=days)).date().isoformat()
