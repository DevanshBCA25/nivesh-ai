"""Market and company news from GDELT (open news database, free to use with attribution).

GDELT allows about one request every 5 seconds, so news is collected by the daily job
(scripts/ingest_news.py) into our own table and the API serves it from there.
We only store headline, link, source and time, and always link to the original article.
"""
from __future__ import annotations

import re
import time
from datetime import datetime, timezone

import httpx

GDELT_URL = "https://api.gdeltproject.org/api/v2/doc/doc"
MARKET_TOPIC = "market"
MARKET_QUERY = '(sensex OR nifty OR "stock market" OR "share market") sourcecountry:IN sourcelang:eng'

_SUFFIXES = re.compile(r"\b(limited|ltd\.?|lt|ltd|inds?\.?|industries|corp(oration)?|co\.?|company|the)\b", re.I)


def company_query(name: str | None, symbol: str) -> str:
    """'RELIANCE INDUSTRIES LTD' -> '"reliance industries" sourcecountry:IN sourcelang:eng'."""
    base = (name or symbol).lower()
    base = re.sub(r"[^a-z0-9& ]", " ", base)
    short = " ".join(_SUFFIXES.sub(" ", base).split()) or symbol.lower()
    words = short.split()
    phrase = " ".join(words[:3]) if len(words) > 1 else f"{words[0]} share"
    return f'"{phrase}" sourcecountry:IN sourcelang:eng'


def parse_articles(payload: dict, limit: int = 12) -> list[dict]:
    seen: set[str] = set()
    out = []
    for a in payload.get("articles", []) or []:
        title = " ".join((a.get("title") or "").split())
        url = a.get("url") or ""
        if not title or not url.startswith("http"):
            continue
        if (a.get("language") or "English") != "English":
            continue
        key = re.sub(r"[^a-z0-9]", "", title.lower())[:80]
        if key in seen:
            continue
        seen.add(key)
        try:
            ts = datetime.strptime(a.get("seendate", ""), "%Y%m%dT%H%M%SZ").replace(tzinfo=timezone.utc).isoformat()
        except ValueError:
            ts = None
        out.append({"title": title, "url": url, "source": a.get("domain"), "published_at": ts,
                    "image": a.get("socialimage") or None})
        if len(out) >= limit:
            break
    return out


def fetch(client: httpx.Client, query: str, timespan: str = "7d", retries: int = 3) -> list[dict]:
    params = {"query": query, "mode": "artlist", "format": "json", "maxrecords": 40,
              "timespan": timespan, "sort": "datedesc"}
    for attempt in range(retries):
        r = client.get(GDELT_URL, params=params)
        if r.status_code == 429:
            time.sleep(10 * (attempt + 1))
            continue
        r.raise_for_status()
        try:
            return parse_articles(r.json())
        except ValueError:
            return []
    return []
