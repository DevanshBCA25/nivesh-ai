"""Market and company headlines from publishers' official RSS feeds.

The daily job (scripts/ingest_news.py) reads a few market feeds, keeps every headline under the
"market" topic and also files a headline under a stock symbol when the company's name appears in it.
We store only headline, link, source name and time, and always link to the original article.
"""
from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

from defusedxml import ElementTree as ET

MARKET_TOPIC = "market"

# News sections shown on the site: key -> label
CATEGORIES = {
    "market": "Markets", "economy": "Economy & Policy", "companies": "Companies", "tech": "Tech",
    "money": "Personal Finance", "funds": "Mutual Funds", "ipo": "IPOs",
}

# (section, source name shown to users, feed URL). A feed that fails is skipped; the others still work.
FEEDS: list[tuple[str, str, str]] = [
    ("market", "The Economic Times", "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms"),
    ("market", "The Economic Times", "https://economictimes.indiatimes.com/markets/stocks/news/rssfeeds/2146842.cms"),
    ("market", "Mint", "https://www.livemint.com/rss/markets"),
    ("market", "Business Standard", "https://www.business-standard.com/rss/markets-106.rss"),
    ("companies", "Business Standard", "https://www.business-standard.com/rss/companies-101.rss"),
    ("companies", "Mint", "https://www.livemint.com/rss/companies"),
    ("economy", "The Economic Times", "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms"),
    ("economy", "Mint", "https://www.livemint.com/rss/economy"),
    ("economy", "Business Standard", "https://www.business-standard.com/rss/economy-102.rss"),
    ("tech", "The Economic Times", "https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms"),
    ("tech", "Mint", "https://www.livemint.com/rss/technology"),
    ("money", "Mint", "https://www.livemint.com/rss/money"),
    ("money", "Business Standard", "https://www.business-standard.com/rss/pf-114.rss"),
    ("funds", "The Economic Times", "https://economictimes.indiatimes.com/mf/rssfeeds/359241701.cms"),
    ("ipo", "The Economic Times", "https://economictimes.indiatimes.com/markets/ipos/fpos/rssfeeds/14655708.cms"),
]

_SUFFIXES = re.compile(r"\b(limited|ltd\.?|lt|ltd|inds?\.?|industries|corp(oration)?|co\.?|company|the|india|of)\b", re.I)
# First words that are too common to identify one company on their own.
_GENERIC = {
    "bank", "state", "national", "indian", "india", "tata", "adani", "bajaj", "hindustan", "power", "steel",
    "united", "general", "new", "star", "global", "capital", "finance", "first", "jindal", "birla", "aditya",
    "mahindra", "godrej", "reliance", "jsw", "icici", "hdfc", "axis", "kotak", "sbi", "larsen", "oil", "coal",
    "gas", "life", "max", "bharat", "central", "union", "punjab", "great", "eastern", "southern", "western",
}
_TAGS = re.compile(r"<[^>]+>")
_MEDIA = "{http://search.yahoo.com/mrss/}"


def _clean(text: str | None) -> str:
    return " ".join(_TAGS.sub(" ", text or "").split())


def parse_feed(xml: bytes | str, source: str, limit: int = 60) -> list[dict]:
    """RSS 2.0 bytes -> [{title, url, source, published_at, image}] (invalid items skipped)."""
    root = ET.fromstring(xml)
    out = []
    for it in root.iter("item"):
        title = _clean(it.findtext("title"))
        url = (it.findtext("link") or "").strip()
        if not title or not url.startswith("http"):
            continue
        ts = None
        raw = it.findtext("pubDate")
        if raw:
            try:
                d = parsedate_to_datetime(raw.strip())
                ts = (d if d.tzinfo else d.replace(tzinfo=timezone.utc)).astimezone(timezone.utc).isoformat()
            except (TypeError, ValueError):
                ts = None
        image = None
        for tag in (f"{_MEDIA}content", f"{_MEDIA}thumbnail", "enclosure"):
            el = it.find(tag)
            if el is not None and (el.get("url") or "").startswith("http"):
                image = el.get("url")
                break
        out.append({"title": title, "url": url, "source": source, "published_at": ts, "image": image})
        if len(out) >= limit:
            break
    return out


def dedupe(items: list[dict]) -> list[dict]:
    """Drop repeats (same link or same headline), newest first."""
    seen: set[str] = set()
    out = []
    for i in sorted(items, key=lambda x: x.get("published_at") or "", reverse=True):
        keys = {i["url"], re.sub(r"[^a-z0-9]", "", i["title"].lower())[:80]}
        if keys & seen:
            continue
        seen |= keys
        out.append(i)
    return out


def recent(items: list[dict], days: int, now: datetime | None = None) -> list[dict]:
    now = now or datetime.now(timezone.utc)
    cut = (now - timedelta(days=days)).isoformat()
    return [i for i in items if (i.get("published_at") or "") >= cut]


def company_patterns(name: str | None, symbol: str) -> list[re.Pattern]:
    """Ways a headline can name a company: its short name, a distinctive first word, its symbol."""
    pats = []
    base = re.sub(r"[^a-z0-9& ]", " ", (name or "").lower())
    words = _SUFFIXES.sub(" ", base).split()
    if len(words) >= 2:
        pats.append(" ".join(words[:2]))
    if words and len(words[0]) >= 4 and words[0] not in _GENERIC:
        pats.append(words[0])
    compiled = [re.compile(rf"(?<![a-z0-9]){re.escape(p)}(?![a-z0-9])", re.I) for p in pats]
    if len(symbol) >= 3 and symbol.isalpha():
        compiled.append(re.compile(rf"(?<![A-Za-z0-9]){re.escape(symbol)}(?![A-Za-z0-9])"))  # case-sensitive
    return compiled


def tag_companies(items: list[dict], companies: list[dict]) -> dict[str, list[dict]]:
    """{symbol: [headlines that name the company]} for the given [{symbol, name}]."""
    out: dict[str, list[dict]] = {}
    for c in companies:
        pats = company_patterns(c.get("name"), c["symbol"])
        if not pats:
            continue
        hits = [i for i in items if any(p.search(i["title"]) for p in pats)]
        if hits:
            out[c["symbol"]] = hits
    return out
