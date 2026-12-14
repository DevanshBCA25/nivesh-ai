import asyncio

from app.services.respcache import cached
from fastapi import APIRouter, HTTPException, Query

from app.config import get_settings
from app.schemas import DISCLAIMER, SipRequest
from app.services import ai, metrics, mf_data

router = APIRouter(prefix="/mf", tags=["mutual funds"])


@router.get("/search")
async def search(q: str = Query(min_length=2, max_length=80)):
    try:
        return {"results": await mf_data.search_schemes(q)}
    except Exception:
        raise HTTPException(status_code=502, detail="Could not load the fund list right now. Please try again in a minute.")


MAX_SUMMARY_CODES = 30


async def _summary_one(code: int) -> dict:
    try:
        meta, nav = await mf_data.scheme_history(code)
    except Exception:
        return {"scheme_code": code, "scheme_name": None, "latest_nav": None,
                "returns": {"1y": None, "3y": None}, "risk": {"level": "Unknown", "score": None},
                "error": "data unavailable"}
    if nav.empty:
        return {"scheme_code": code, "scheme_name": meta.get("scheme_name"), "latest_nav": None,
                "returns": {"1y": None, "3y": None}, "risk": {"level": "Unknown", "score": None}}
    vol = metrics.annual_volatility(nav, 3)
    return {
        "scheme_code": code,
        "scheme_name": meta.get("scheme_name"),
        "latest_nav": float(nav.iloc[-1]),
        "returns": {"1y": metrics.point_to_point_cagr(nav, 1), "3y": metrics.point_to_point_cagr(nav, 3)},
        "risk": metrics.risk_level(vol, metrics.max_drawdown(nav)),
    }


@router.get("/summary")
async def summary(codes: str = Query(min_length=1, max_length=400)):
    """Short stats for many schemes at once (used by the watchlist)."""
    try:
        parsed = list(dict.fromkeys(int(c) for c in codes.split(",") if c.strip()))
    except ValueError:
        raise HTTPException(status_code=422, detail="codes must be comma-separated numbers")
    if not parsed or len(parsed) > MAX_SUMMARY_CODES:
        raise HTTPException(status_code=422, detail=f"Send between 1 and {MAX_SUMMARY_CODES} codes")
    return {"results": await asyncio.gather(*(_summary_one(c) for c in parsed)), "disclaimer": DISCLAIMER}


def analyze_series(nav, risk_free: float) -> dict:
    c1 = metrics.point_to_point_cagr(nav, 1)
    c3 = metrics.point_to_point_cagr(nav, 3)
    c5 = metrics.point_to_point_cagr(nav, 5)
    vol = metrics.annual_volatility(nav, 3)
    mdd = metrics.max_drawdown(nav)
    sharpe = metrics.sharpe_ratio(c3 if c3 is not None else c1, vol, risk_free)
    rng = metrics.best_available_range(nav, 5)
    return {
        "returns": {"1y": c1, "3y": c3, "5y": c5},
        "volatility_3y": vol,
        "max_drawdown": mdd,
        "sharpe_3y": sharpe,
        "risk": metrics.risk_level(vol, mdd),
        "rolling_range": rng.__dict__ if rng else None,
    }


@router.get("/{code}")
@cached(1800)
async def analyze(code: int, explain: bool = True):
    try:
        meta, nav = await mf_data.scheme_history(code)
    except Exception:
        raise HTTPException(status_code=502, detail="Could not load NAV data right now. Please try again.")
    if nav.empty:
        raise HTTPException(status_code=404, detail="No NAV data found for this scheme.")
    stats = analyze_series(nav, get_settings().risk_free_rate)
    weekly = nav.resample("W").last().dropna()
    result = {
        "scheme_code": code,
        "meta": meta,
        "latest_nav": float(nav.iloc[-1]),
        "latest_date": nav.index[-1].date().isoformat(),
        "history_start": nav.index[0].date().isoformat(),
        **stats,
        # expense ratio comes from AMFI TER data (planned ingest, see roadmap)
        "expense_ratio": None,
        "chart": [{"d": d.date().isoformat(), "v": round(float(v), 4)} for d, v in weekly.items()],
        "disclaimer": DISCLAIMER,
    }
    if explain:
        facts = {
            "name": meta.get("scheme_name", "This fund"),
            "category": meta.get("scheme_category"),
            "cagr_1y": stats["returns"]["1y"], "cagr_3y": stats["returns"]["3y"],
            "cagr_5y": stats["returns"]["5y"], "volatility": stats["volatility_3y"],
            "max_drawdown": stats["max_drawdown"], "sharpe": stats["sharpe_3y"],
            "risk_level": stats["risk"]["level"],
        }
        result["ai"] = await ai.explain(facts)
    return result


def sip_projection(req: SipRequest, rates: tuple[float, float, float], basis: str) -> dict:
    worst, avg, best = rates
    invested = metrics.total_invested(req.monthly, req.years, req.step_up)
    out = {
        "basis": basis,
        "invested": round(invested),
        "scenarios": {
            name: {"annual_rate": r, "value": round(metrics.sip_future_value(req.monthly, r, req.years, req.step_up))}
            for name, r in (("worst", worst), ("average", avg), ("best", best))
        },
        "disclaimer": DISCLAIMER,
    }
    if req.target:
        out["goal"] = {
            "target": req.target,
            "monthly_needed": {
                name: round(metrics.sip_needed_for_goal(req.target, r, req.years, req.step_up))
                for name, r in (("worst", worst), ("average", avg), ("best", best))
            },
        }
    return out


@router.post("/sip")
async def sip(req: SipRequest):
    if req.scheme_code is None:
        return sip_projection(req, req.assumed_rates, "assumed")
    try:
        meta, nav = await mf_data.scheme_history(req.scheme_code)
    except Exception:
        raise HTTPException(status_code=502, detail="Could not load NAV data right now. Please try again.")
    picked = metrics.sip_scenario_rates(nav, req.years)
    if picked is None:
        out = sip_projection(req, req.assumed_rates, "assumed")
        out["note"] = "This fund does not have enough history yet, so general assumptions were used."
        return out
    rates, rng = picked
    out = sip_projection(req, rates, "historical_rolling")
    out["range_stats"] = rng.__dict__
    out["scheme_name"] = meta.get("scheme_name")
    return out
