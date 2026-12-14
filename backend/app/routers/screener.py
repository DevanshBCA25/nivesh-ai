from app.services.respcache import cached
from fastapi import APIRouter, HTTPException, Query
from starlette.concurrency import run_in_threadpool

from app.schemas import STOCK_DISCLAIMER
from app.services.stock_store import METRIC_COLS, get_store

router = APIRouter(prefix="/screener", tags=["screener"])


@router.get("")
@cached(1800)
async def screen(
    ret_1y_min: float | None = None, ret_1y_max: float | None = None,
    ret_3m_min: float | None = None, ret_3m_max: float | None = None,
    volatility_1y_max: float | None = None, beta_1y_min: float | None = None, beta_1y_max: float | None = None,
    max_drawdown_1y_min: float | None = None, from_high_min: float | None = None, from_high_max: float | None = None,
    avg_turnover_min: float | None = None, last_close_min: float | None = None, last_close_max: float | None = None,
    risk: str | None = Query(None, description="comma separated: Low,Medium,High"),
    sort: str = "avg_turnover", asc: bool = False, limit: int = Query(50, ge=1, le=200),
):
    if sort not in METRIC_COLS:
        raise HTTPException(status_code=422, detail="Unknown sort column")
    levels = [x for x in (risk or "").split(",") if x in {"Low", "Medium", "High"}]
    f = {k: v for k, v in locals().items() if k not in ("risk", "levels")}
    f["risk"] = levels
    try:
        rows = await run_in_threadpool(get_store().query_metrics, f)
    except Exception:
        raise HTTPException(status_code=502, detail="Screener data is not available right now.")
    return {"results": rows, "count": len(rows),
            "note": "Numbers are from past prices, updated daily after market close. A screen is not a recommendation.",
            "disclaimer": STOCK_DISCLAIMER}
