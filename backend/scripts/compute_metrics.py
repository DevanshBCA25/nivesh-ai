"""Recompute screener metrics for every stock (run daily after ingest_nse).

Usage (from backend/): python -m scripts.compute_metrics
"""
from __future__ import annotations

import time

from app.services.screener import compute_all, start_date
from app.services.stock_store import NIFTY, get_store


def main() -> None:
    t0 = time.time()
    store = get_store()
    eod = store.eod_since(start_date())
    print(f"loaded {len(eod)} rows for {eod['symbol'].nunique() if len(eod) else 0} symbols in {time.time() - t0:.0f}s")
    index = store.index_history(NIFTY)
    names = {r["symbol"]: (r.get("name"), r.get("series") or "EQ") for r in store.master_all()}
    rows = compute_all(eod, index, names)
    store.save_metrics(rows)
    print(f"saved metrics for {len(rows)} stocks in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
