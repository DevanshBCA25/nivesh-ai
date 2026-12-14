from datetime import date, timedelta

import httpx
import pandas as pd
from fastapi import APIRouter, HTTPException, Query
from starlette.concurrency import run_in_threadpool

from app.schemas import STOCK_DISCLAIMER
from app.services import markets
from app.services.respcache import cached
from app.services.stock_store import get_store

router = APIRouter(tags=["markets"])


@cached(1800)
async def _quotes() -> dict[str, dict]:
    day = await run_in_threadpool(get_store().latest_day)
    return {q["symbol"]: q for q in markets.quote_rows(day)}


def _weekly(series) -> list[dict]:
    if series is None or series.empty:
        return []
    s = series[series.index >= series.index[-1] - pd.Timedelta(days=365)].resample("W").last().dropna()
    return [{"d": d.date().isoformat(), "v": round(float(v), 2)} for d, v in s.items()]


@router.get("/markets/overview")
@cached(1800)
async def overview():
    store = get_store()
    try:
        rows = await run_in_threadpool(store.index_latest)
        quotes = list((await _quotes()).values())
        spark = {}
        for name in markets.HEADLINE[:4]:
            spark[name] = _weekly(await run_in_threadpool(store.index_history, name))
        highs = await run_in_threadpool(store.query_metrics, {"from_high_min": -0.0001, "avg_turnover_min": 1e8,
                                                              "sort": "avg_turnover", "limit": 30})
        highs = [h for h in highs if not markets.is_fund_like(h["symbol"], h.get("name"))][:10]
    except Exception:
        raise HTTPException(status_code=502, detail="Market data is not available right now.")
    headline = markets.index_moves(rows, markets.HEADLINE)
    for h in headline:
        h["chart"] = spark.get(h["name"], [])
    sectors = sorted(markets.index_moves(rows, markets.SECTORS), key=lambda x: x["change_pct"] or 0, reverse=True)
    return {"as_of": headline[0]["date"] if headline else None, "indices": headline, "sectors": sectors,
            **markets.movers(quotes), "at_52w_high": highs,
            "note": "End-of-day data from NSE, updated every evening. Not live prices.",
            "disclaimer": STOCK_DISCLAIMER}


@router.get("/stocks/quotes")
async def quotes(symbols: str = Query(min_length=1, max_length=1200)):
    syms = [s.strip().upper() for s in symbols.split(",") if s.strip()][:60]
    try:
        q = await _quotes()
        mets = {m["symbol"]: m for m in await run_in_threadpool(get_store().metrics_for, syms)}
    except Exception:
        raise HTTPException(status_code=502, detail="Prices are not available right now.")
    out = []
    for s in syms:
        row = q.get(s)
        if not row:
            out.append({"symbol": s, "error": "Not found"})
            continue
        m = mets.get(s, {})
        out.append({**row, "ret_1y": m.get("ret_1y"), "from_high": m.get("from_high"),
                    "volatility_1y": m.get("volatility_1y"), "risk_level": m.get("risk_level") or "Unknown"})
    return {"results": out, "disclaimer": STOCK_DISCLAIMER}


GROUPS = {"broad": markets.BROAD, "sectors": markets.SECTORS, "bonds": markets.BONDS}


@router.get("/markets/indices")
@cached(1800)
async def indices(group: str = Query("all", pattern="^(all|broad|sectors|bonds)$")):
    store = get_store()
    try:
        dates = markets.period_dates(await run_in_threadpool(store.index_dates))
        rows = await run_in_threadpool(store.index_on, sorted(set(dates.values())))
    except Exception:
        raise HTTPException(status_code=502, detail="Index data is not available right now.")
    names = None if group == "all" else GROUPS[group]
    table = markets.index_table(rows, dates, names)
    if group == "all":
        bonds = set(markets.BONDS) | {n for n in (r["name"] for r in table) if "G-Sec" in n or "Bond" in n or "Rate" in n}
        table = [r for r in table if r["name"] not in bonds]
    return {"as_of": dates.get("now"), "group": group, "indices": table,
            "note": "1D to 1Y are simple changes; 3Y and 5Y are per-year (CAGR). Past data, not a promise."}


@router.get("/markets/etfs")
@cached(1800)
async def etfs():
    try:
        q = [v for v in (await _quotes()).values() if markets.is_fund_like(v["symbol"], v.get("name"))
             and (v.get("turnover") or 0) > 0]
        mets = {m["symbol"]: m for m in await run_in_threadpool(get_store().metrics_for, [v["symbol"] for v in q])}
    except Exception:
        raise HTTPException(status_code=502, detail="ETF data is not available right now.")
    rows = []
    for v in sorted(q, key=lambda x: x.get("turnover") or 0, reverse=True):
        m = mets.get(v["symbol"], {})
        rows.append({**v, "kind": markets.etf_kind(v["symbol"], v.get("name")), "ret_1y": m.get("ret_1y"),
                     "volatility_1y": m.get("volatility_1y"), "from_high": m.get("from_high")})
    return {"etfs": rows, "note": "ETFs trade on NSE like shares. Prices are end-of-day.",
            "disclaimer": STOCK_DISCLAIMER}


FX_URL = "https://api.frankfurter.dev/v1/{start}..?base=EUR&symbols={symbols}"


@router.get("/markets/currencies")
@cached(6 * 3600)
async def currencies():
    start = (date.today() - timedelta(days=400)).isoformat()
    try:
        async with httpx.AsyncClient(timeout=20, follow_redirects=True) as c:
            syms = ",".join(["INR", *(k for k in markets.CURRENCIES if k != "EUR")])
            r = await c.get(FX_URL.format(start=start, symbols=syms))
            r.raise_for_status()
            # base=EUR keeps full precision (base=INR rounds small rates like EUR to 0.01)
            series = markets.eur_to_inr_base(r.json().get("rates", {}))
    except Exception:
        raise HTTPException(status_code=502, detail="Currency rates are not available right now.")
    as_of, rows, chart = markets.fx_table(series)
    return {"as_of": as_of, "rates": rows, "usd_inr_chart": chart,
            "note": "Reference rates published by the European Central Bank (via Frankfurter), once per working day. "
                    "Banks and money changers charge their own rates."}
