"""Portfolio tracker: value, profit/loss and risk of a user's holdings (holdings are kept by the client)."""
import asyncio
from typing import Literal

import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.schemas import STOCK_DISCLAIMER
from app.services import metrics, mf_data
from app.services.stock_store import NIFTY, get_store

router = APIRouter(prefix="/portfolio", tags=["portfolio"])


class Holding(BaseModel):
    kind: Literal["stock", "mf"]
    ref: str = Field(min_length=1, max_length=20)  # NSE symbol or AMFI scheme code
    qty: float = Field(gt=0, le=1e9)               # shares or units
    avg_price: float = Field(gt=0, le=1e9)         # buy price per share / unit


class PortfolioIn(BaseModel):
    holdings: list[Holding] = Field(min_length=1, max_length=50)


async def _series(h: Holding) -> tuple[str, pd.Series]:
    if h.kind == "mf":
        meta, nav = await mf_data.scheme_history(int(h.ref))
        return meta.get("scheme_name") or h.ref, nav

    def load():
        store = get_store()
        info = store.info(h.ref.upper())
        if not info:
            return h.ref, pd.Series(dtype=float)
        raw = store.history(info["symbol"], info["series"])
        if raw.empty:
            return info.get("name") or h.ref, pd.Series(dtype=float)
        return info.get("name") or h.ref, metrics.adjust_for_corporate_actions(raw["close"], raw["prev_close"])

    return await run_in_threadpool(load)


@router.post("/value")
async def value(body: PortfolioIn):
    for h in body.holdings:
        if h.kind == "mf" and not h.ref.isdigit():
            raise HTTPException(status_code=422, detail=f"Mutual fund code must be a number: {h.ref}")
    try:
        loaded = await asyncio.gather(*(_series(h) for h in body.holdings))
    except Exception:
        raise HTTPException(status_code=502, detail="Could not load prices right now. Please try again.")

    rows, series = [], {}
    for h, (name, s) in zip(body.holdings, loaded):
        if s.empty:
            rows.append({"kind": h.kind, "ref": h.ref, "name": name, "error": "No price data found"})
            continue
        price = float(s.iloc[-1])
        invested, current = h.qty * h.avg_price, h.qty * price
        rows.append({
            "kind": h.kind, "ref": h.ref, "name": name, "qty": h.qty, "avg_price": h.avg_price,
            "price": price, "price_date": s.index[-1].date().isoformat(),
            "invested": invested, "value": current, "pnl": current - invested,
            "pnl_pct": current / invested - 1, "ret_1y": metrics.point_to_point_cagr(s, 1),
            "volatility_1y": metrics.annual_volatility(s, 1),
        })
        series[f"{h.kind}:{h.ref}"] = (s, current)

    ok = [r for r in rows if "error" not in r]
    total_inv = sum(r["invested"] for r in ok)
    total_val = sum(r["value"] for r in ok)
    for r in ok:
        r["weight"] = r["value"] / total_val if total_val else 0

    # Portfolio history over the last year, holding today's weights (buy-and-hold approximation)
    risk = {"volatility_1y": None, "max_drawdown_1y": None, "beta_1y": None, "level": "Unknown", "score": None}
    chart = []
    if series and total_val:
        frames = {}
        for key, (s, v) in series.items():
            s = s[~s.index.duplicated()]
            frames[key] = (s / s.iloc[-1]) * v
        df = pd.concat(frames, axis=1).sort_index().ffill()
        df = df[df.index >= df.index[-1] - pd.Timedelta(days=365)].dropna()
        if len(df) > 30:
            port = df.sum(axis=1)
            vol = metrics.annual_volatility(port, None)
            mdd = metrics.max_drawdown(port)
            index = await run_in_threadpool(get_store().index_history, NIFTY)
            b = metrics.beta(port, index, 1) if not index.empty else None
            lvl = metrics.risk_level(vol, mdd)
            risk = {"volatility_1y": vol, "max_drawdown_1y": mdd, "beta_1y": b, **lvl}
            weekly = (port / port.iloc[0] * 100).resample("W").last().dropna()
            chart = [{"d": d.date().isoformat(), "v": round(float(v), 2)} for d, v in weekly.items()]

    by_kind = {}
    for r in ok:
        by_kind[r["kind"]] = by_kind.get(r["kind"], 0) + r["value"]
    return {
        "holdings": rows,
        "totals": {"invested": total_inv, "value": total_val, "pnl": total_val - total_inv,
                   "pnl_pct": (total_val / total_inv - 1) if total_inv else None},
        "allocation": {k: v / total_val for k, v in by_kind.items()} if total_val else {},
        "risk": risk,
        "chart": chart,
        "chart_note": "How today's mix would have moved over the last year (starts at 100).",
        "disclaimer": STOCK_DISCLAIMER,
    }
