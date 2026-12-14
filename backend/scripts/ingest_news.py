"""Collect market and company headlines from publisher RSS feeds into our DB (run daily).

Usage (from backend/): python -m scripts.ingest_news [--top 300]
"""
from __future__ import annotations

import argparse

import httpx

from app.services import news
from app.services.stock_store import get_store

KEEP_DAYS_MARKET = 3
KEEP_DAYS_COMPANY = 30


def merge(old: list[dict], new: list[dict], days: int, keep: int) -> list[dict]:
    return news.recent(news.dedupe(new + old), days)[:keep]


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--top", type=int, default=300, help="how many most-traded stocks to tag")
    a = p.parse_args()
    store = get_store()

    by_cat: dict[str, list[dict]] = {}
    with httpx.Client(timeout=20, follow_redirects=True,
                      headers={"User-Agent": "Mozilla/5.0 (compatible; nivesh-ai-news/2.0)"}) as c:
        for cat, source, url in news.FEEDS:
            try:
                r = c.get(url)
                r.raise_for_status()
                got = news.parse_feed(r.content, source)
            except Exception as e:  # one bad feed must not stop the others
                print(f"{url}: failed ({type(e).__name__}: {e})", flush=True)
                continue
            print(f"[{cat}] {url}: {len(got)} headlines", flush=True)
            by_cat.setdefault(cat, []).extend(got)
    items = news.dedupe([i for v in by_cat.values() for i in v])
    if not items:
        print("done: no headlines fetched")
        return

    for cat, got in by_cat.items():
        if cat != news.MARKET_TOPIC:
            store.save_news(f"cat:{cat}", merge(store.get_news(f"cat:{cat}", 60), got, 5, 40))
    items_market = by_cat.get(news.MARKET_TOPIC, [])
    market = merge(store.get_news(news.MARKET_TOPIC, 60), items_market, KEEP_DAYS_MARKET, 40)
    store.save_news(news.MARKET_TOPIC, market)
    tagged = news.tag_companies(items, store.top_symbols(a.top))
    for sym, hits in tagged.items():
        store.save_news(sym, merge(store.get_news(sym, 30), hits, KEEP_DAYS_COMPANY, 20))
    print(f"done: {len(items)} headlines, {len(market)} in market feed, {len(tagged)} companies tagged")


if __name__ == "__main__":
    main()
