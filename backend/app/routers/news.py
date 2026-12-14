import re

from app.services.respcache import cached
from fastapi import APIRouter, HTTPException, Query
from starlette.concurrency import run_in_threadpool

from app.services import ai, news
from app.services.stock_store import get_store

router = APIRouter(prefix="/news", tags=["news"])


@router.get("")
@cached(1800)
async def get_news(symbol: str | None = Query(None, max_length=20), category: str | None = Query(None, max_length=20),
                   summary: bool = True):
    topic = news.MARKET_TOPIC
    if category and category != news.MARKET_TOPIC:
        if category not in news.CATEGORIES:
            raise HTTPException(status_code=422, detail="Unknown news section")
        topic = f"cat:{category}"
    if symbol:
        topic = symbol.strip().upper()
        if not re.match(r"^[A-Z0-9&\-]{1,20}$", topic):
            raise HTTPException(status_code=422, detail="Invalid symbol")
    try:
        items = await run_in_threadpool(get_store().get_news, topic, 30)
    except Exception:
        raise HTTPException(status_code=502, detail="Could not load news right now.")
    out = {"topic": topic, "categories": news.CATEGORIES, "items": items,
           "attribution": "Headlines from publisher RSS feeds (The Economic Times, Mint, Business Standard). Each story links to the original article."}
    if summary and items:
        label = ("the Indian stock market" if topic == news.MARKET_TOPIC
                 else f"Indian {news.CATEGORIES[category].lower()} news" if topic.startswith("cat:") else topic)
        out["summary"] = await ai.summarize_headlines(label, [i["title"] for i in items])
    return out
