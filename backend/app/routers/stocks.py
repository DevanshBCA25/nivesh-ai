import re

import pandas as pd
from app.services.respcache import cached
from fastapi import APIRouter, HTTPException, Query
from starlette.concurrency import run_in_threadpool

from app.schemas import STOCK_DISCLAIMER
from app.services import ai, metrics
from app.services.stock_report import build_report
from app.services.stock_store import NIFTY, get_store

router = APIRouter(prefix="/stocks", tags=["stocks"])
SYMBOL_RE = re.compile(r"^[A-Z0-9&\-]{1,20}$")
MAX_COMPARE = 5


def _check(symbol: str) -> str:
    s = symbol.strip().upper()
    if not SYMBOL_RE.match(s):
        raise HTTPException(status_code=422, detail="Invalid symbol")
    return s


def load(symbol: str) -> tuple[dict, pd.DataFrame, pd.Series]:
    store = get_store()
    info = store.info(symbol)
    if not info:
        raise HTTPException(status_code=404, detail=f"{symbol} was not found in our database.")
    raw = store.history(symbol, info["series"])
    if raw.empty:
        raise HTTPException(status_code=404, detail=f"No price data found for {symbol}.")
    adj = metrics.adjust_for_corporate_actions(raw["close"], raw["prev_close"])
    return info, raw, adj


@router.get("/search")
async def search(q: str = Query(min_length=1, max_length=40)):
    try:
        return {"results": await run_in_threadpool(get_store().search, q)}
    except Exception:
        raise HTTPException(status_code=502, detail="Could not load the stock list right now.")


@router.get("/compare")
@cached(1800)
async def compare(symbols: str = Query(min_length=1, max_length=120), years: int = Query(1, ge=1, le=5)):
    syms = list(dict.fromkeys(_check(s) for s in symbols.split(",") if s.strip()))
    if not 2 <= len(syms) <= MAX_COMPARE:
        raise HTTPException(status_code=422, detail=f"Pick between 2 and {MAX_COMPARE} stocks")

    def work():
        index = get_store().index_history(NIFTY)
        rows, series = [], {}
        for s in syms:
            info, raw, adj = load(s)
            rep = build_report(adj, raw, index)
            rows.append({"symbol": s, "name": info.get("name"), **{k: rep[k] for k in (
                "returns", "volatility_1y", "max_drawdown", "beta_1y", "sharpe_1y", "range_52w", "risk")}})
            series[s] = adj
        start = max(sr.index[-1] for sr in series.values()) - pd.Timedelta(days=round(years * 365.25))
        df = pd.concat(series, axis=1).ffill()
        df = df[df.index >= start].dropna()
        if df.empty:
            return rows, []
        df = (df / df.iloc[0] * 100).resample("W").last().dropna()
        chart = [{"d": d.date().isoformat(), **{k: round(float(v), 2) for k, v in r.items()}} for d, r in df.iterrows()]
        return rows, chart

    rows, chart = await run_in_threadpool(work)
    return {"stocks": rows, "chart": chart, "chart_note": "All stocks start at 100 so growth can be compared fairly.",
            "disclaimer": STOCK_DISCLAIMER}


@router.get("/{symbol}")
@cached(1800)
async def report(symbol: str, explain: bool = True):
    sym = _check(symbol)

    def work():
        info, raw, adj = load(sym)
        index = get_store().index_history(NIFTY)
        return info, raw, adj, build_report(adj, raw, index), index

    info, raw, adj, rep, index = await run_in_threadpool(work)
    nifty = index.reindex(adj.index).ffill()
    vol = raw["volume"].reindex(adj.index) if "volume" in raw else None
    weekly = adj.resample("W").last().dropna()
    out = {
        "symbol": sym, "name": info.get("name"), "isin": info.get("isin"), "series": info.get("series"),
        "last_close": float(raw["close"].iloc[-1]), "last_date": raw.index[-1].date().isoformat(),
        "history_start": raw.index[0].date().isoformat(),
        **rep,
        "chart": [{"d": d.date().isoformat(), "v": round(float(v), 2)} for d, v in weekly.items()],
        # daily adjusted closes for the advanced chart (ranges, moving averages, Nifty overlay, volume)
        "daily": [{"d": d.date().isoformat(), "v": round(float(v), 2),
                   "n": (round(float(nifty[d]), 2) if pd.notna(nifty.get(d)) else None),
                   "vol": (int(vol[d]) if vol is not None and pd.notna(vol.get(d)) else None)}
                  for d, v in adj.items()],
        "disclaimer": STOCK_DISCLAIMER,
    }
    if explain:
        out["ai"] = await ai.explain({
            "name": info.get("name") or sym, "type": "stock",
            "cagr_1y": rep["returns"]["1y"], "cagr_3y": rep["returns"]["3y"], "cagr_5y": rep["returns"]["5y"],
            "volatility": rep["volatility_1y"], "max_drawdown": rep["max_drawdown"], "sharpe": rep["sharpe_1y"],
            "beta": rep["beta_1y"], "nifty_1y": rep["nifty_1y"], "risk_level": rep["risk"]["level"],
        })
    return out
