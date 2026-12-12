"""Download NSE bhavcopy + index closes into our own database (Supabase or local SQLite).

Usage (from backend/):
  python -m scripts.ingest_nse                       # today (run after ~7 PM IST)
  python -m scripts.ingest_nse --date 2026-12-11     # one day
  python -m scripts.ingest_nse --from 2023-12-01     # backfill up to today (one time, ~3 years ≈ 20-30 min)
  python -m scripts.ingest_nse --dry-run             # download + parse only
"""
from __future__ import annotations

import argparse
import time
from datetime import date, datetime, timedelta, timezone

from app.services.nse_data import fetch_day, nse_client
from app.services.stock_store import get_store

IST = timezone(timedelta(hours=5, minutes=30))


def daterange(start: date, end: date):
    d = start
    while d <= end:
        if d.weekday() < 5:  # NSE closed on weekends
            yield d
        d += timedelta(days=1)


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--date")
    p.add_argument("--from", dest="start")
    p.add_argument("--to", dest="end")
    p.add_argument("--dry-run", action="store_true")
    a = p.parse_args()

    today = datetime.now(IST).date()
    parse = lambda s: datetime.strptime(s, "%Y-%m-%d").date()  # noqa: E731
    if a.start:
        days = list(daterange(parse(a.start), parse(a.end) if a.end else today))
    else:
        days = [parse(a.date) if a.date else today]

    store = None if a.dry_run else get_store()
    print(f"store: {type(store).__name__ if store else 'dry-run'}, days: {len(days)}")
    ok = skipped = failed = 0
    client = nse_client()
    for i, d in enumerate(days):
        try:
            res = fetch_day(client, d)
        except Exception as e:  # network hiccup: refresh cookies once and retry
            client = nse_client()
            try:
                res = fetch_day(client, d)
            except Exception:
                print(f"{d}: failed ({e})")
                failed += 1
                continue
        if res is None:
            skipped += 1  # holiday / not published yet
            continue
        stocks, idx = res
        if store:
            store.save_day(stocks, idx)
        ok += 1
        print(f"{d}: {len(stocks)} stocks, {len(idx)} indices")
        if len(days) > 1:
            time.sleep(0.7)  # be gentle with NSE
            if i % 50 == 49:
                client = nse_client()
    print(f"done: {ok} days saved, {skipped} holidays/missing, {failed} failed")


if __name__ == "__main__":
    main()
