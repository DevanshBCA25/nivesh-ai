"""Pure performance and risk calculations on a NAV / price series.

All functions take a pandas Series of prices indexed by a sorted DatetimeIndex.
Nothing here gives advice: it only describes what happened in the past.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np
import pandas as pd

TRADING_DAYS = 252
DAYS_PER_YEAR = 365.25


def _clean(series: pd.Series) -> pd.Series:
    s = series.dropna()
    s = s[s > 0]
    return s.sort_index()


def point_to_point_cagr(series: pd.Series, years: float) -> float | None:
    """Annualised return over the last `years` years. None if history is too short."""
    s = _clean(series)
    if s.empty:
        return None
    end_date = s.index[-1]
    start_target = end_date - pd.Timedelta(days=round(years * DAYS_PER_YEAR))
    if s.index[0] > start_target + pd.Timedelta(days=7):
        return None
    start_val = s.asof(start_target)
    if start_val is None or (isinstance(start_val, float) and math.isnan(start_val)):
        return None
    end_val = s.iloc[-1]
    if years < 1:
        return float(end_val / start_val - 1)
    return float((end_val / start_val) ** (1 / years) - 1)


def annual_volatility(series: pd.Series, years: float | None = 3) -> float | None:
    """Annualised standard deviation of daily returns (over last `years` years)."""
    s = _clean(series)
    if years is not None and not s.empty:
        s = s[s.index >= s.index[-1] - pd.Timedelta(days=round(years * DAYS_PER_YEAR))]
    rets = s.pct_change().dropna()
    if len(rets) < 20:
        return None
    return float(rets.std(ddof=1) * math.sqrt(TRADING_DAYS))


def sharpe_ratio(cagr: float | None, vol: float | None, risk_free: float) -> float | None:
    if cagr is None or not vol:
        return None
    return float((cagr - risk_free) / vol)


def max_drawdown(series: pd.Series) -> float | None:
    """Worst peak-to-bottom fall, as a negative fraction (e.g. -0.35)."""
    s = _clean(series)
    if len(s) < 2:
        return None
    running_peak = s.cummax()
    dd = s / running_peak - 1
    return float(dd.min())


def rolling_cagr(series: pd.Series, years: int) -> pd.Series:
    """CAGR for every `years`-long window ending on each date (resampled monthly)."""
    s = _clean(series)
    if s.empty:
        return pd.Series(dtype=float)
    monthly = s.resample("ME").last().dropna()
    months = years * 12
    if len(monthly) <= months:
        return pd.Series(dtype=float)
    ratio = monthly / monthly.shift(months)
    return (ratio ** (1 / years) - 1).dropna()


@dataclass
class RangeStats:
    worst: float
    p10: float
    median: float
    p90: float
    best: float
    samples: int
    window_years: int


def rolling_return_range(series: pd.Series, years: int) -> RangeStats | None:
    rc = rolling_cagr(series, years)
    if len(rc) < 6:
        return None
    arr = rc.to_numpy()
    return RangeStats(
        worst=float(arr.min()),
        p10=float(np.percentile(arr, 10)),
        median=float(np.percentile(arr, 50)),
        p90=float(np.percentile(arr, 90)),
        best=float(arr.max()),
        samples=int(len(arr)),
        window_years=years,
    )


def best_available_range(series: pd.Series, preferred_years: int) -> RangeStats | None:
    """Try the requested window, then shorter ones, so young funds still get a range."""
    for y in sorted({preferred_years, 5, 3, 1}, reverse=True):
        if y > preferred_years:
            continue
        r = rolling_return_range(series, y)
        if r is not None:
            return r
    return None


# ---------- risk level ----------

def risk_level(vol: float | None, mdd: float | None) -> dict:
    """Low / Medium / High from volatility and max drawdown, with a 0-100 score."""
    if vol is None:
        return {"level": "Unknown", "score": None}
    vol_score = min(vol / 0.30, 1.0) * 70          # 30%+ yearly swings = max
    dd_score = min(abs(mdd or 0) / 0.60, 1.0) * 30  # 60%+ fall = max
    score = round(vol_score + dd_score)
    if score < 25:
        level = "Low"
    elif score < 50:
        level = "Medium"
    else:
        level = "High"
    return {"level": level, "score": score}


# ---------- SIP maths ----------

def sip_future_value(monthly: float, annual_rate: float, years: float, step_up: float = 0.0) -> float:
    """Value of a monthly SIP (paid at start of month), with optional yearly step-up."""
    r = (1 + annual_rate) ** (1 / 12) - 1
    months = int(round(years * 12))
    value = 0.0
    amount = monthly
    for m in range(months):
        if m > 0 and m % 12 == 0:
            amount *= 1 + step_up
        value = (value + amount) * (1 + r)
    return value


def total_invested(monthly: float, years: float, step_up: float = 0.0) -> float:
    months = int(round(years * 12))
    total, amount = 0.0, monthly
    for m in range(months):
        if m > 0 and m % 12 == 0:
            amount *= 1 + step_up
        total += amount
    return total


def sip_needed_for_goal(target: float, annual_rate: float, years: float, step_up: float = 0.0) -> float:
    """Monthly SIP needed to reach `target` at `annual_rate` (linear in amount)."""
    per_rupee = sip_future_value(1.0, annual_rate, years, step_up)
    return target / per_rupee if per_rupee > 0 else float("inf")


def historical_sip_outcomes(series: pd.Series, years: int) -> list[float]:
    """Actual result multiple (final value / invested) of every past `years`-long monthly SIP."""
    s = _clean(series)
    if s.empty:
        return []
    monthly = s.resample("MS").first().dropna()
    months = years * 12
    out: list[float] = []
    navs = monthly.to_numpy()
    for start in range(0, len(navs) - months):
        units = (1.0 / navs[start:start + months]).sum()
        final_value = units * navs[start + months]
        out.append(float(final_value / months))
    return out
