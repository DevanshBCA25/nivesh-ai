"""Collect market news + news for the most traded stocks into our DB (run daily).

Usage (from backend/): python -m scripts.ingest_news [--top 40]
"""
from __future__ import annotations

import argparse
import time

import httpx

from app.services import news
from app.services.stock_store import get_store

GAP_SECONDS = 6  # GDELT asks for at most one request per 5 seconds
BUDGET_SECONDS = 20 * 60  # stop after 20 minutes so a slow news source never stalls the daily job


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--top", type=int, default=40)
    a = p.parse_args()
    store = get_store()
    topics = [(news.MARKET_TOPIC, news.MARKET_QUERY, "2d")]
    for s in store.top_symbols(a.top):
        topics.append((s["symbol"], news.company_query(s.get("name"), s["symbol"]), "7d"))
    ok = 0
    started = time.monotonic()
    with httpx.Client(timeout=20, headers={"User-Agent": "nivesh-ai-news/1.0"}) as c:
        for i, (topic, query, span) in enumerate(topics):
            if time.monotonic() - started > BUDGET_SECONDS:
                print(f"time budget reached, skipping the last {len(topics) - i} topics", flush=True)
                break
            if i:
                time.sleep(GAP_SECONDS)
            try:
                items = news.fetch(c, query, span)
            except Exception as e:
                print(f"{topic}: failed ({e})", flush=True)
                continue
            if items:
                store.save_news(topic, items)
                ok += 1
            print(f"{topic}: {len(items)} articles", flush=True)
    print(f"done: {ok}/{len(topics)} topics saved")


if __name__ == "__main__":
    main()
