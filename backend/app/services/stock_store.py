"""Where our own stock database lives.

- Supabase (Postgres) when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set (production)
- Local SQLite file otherwise (laptop / testing): backend/data/market.db
Both expose the same methods.
"""
from __future__ import annotations

import sqlite3
import threading
from functools import lru_cache
from pathlib import Path

import httpx
import pandas as pd

from app.config import get_settings

NIFTY = "Nifty 50"
EOD_COLS = ["symbol", "series", "trade_date", "open", "high", "low", "close", "prev_close", "volume", "turnover"]


def master_rows(rows: list[dict]) -> list[dict]:
    latest: dict[str, dict] = {}
    for r in rows:
        latest[r["symbol"]] = {"symbol": r["symbol"], "name": r.get("name"), "isin": r.get("isin"),
                               "series": r["series"], "last_date": r["trade_date"]}
    return list(latest.values())


def _history_frame(records: list[dict]) -> pd.DataFrame:
    if not records:
        return pd.DataFrame(columns=["close", "prev_close", "volume", "turnover", "high", "low"])
    df = pd.DataFrame(records)
    df["trade_date"] = pd.to_datetime(df["trade_date"])
    df = df.drop_duplicates("trade_date").set_index("trade_date").sort_index()
    for c in ("close", "prev_close", "volume", "turnover", "high", "low"):
        df[c] = pd.to_numeric(df.get(c), errors="coerce")
    return df


class SqliteStore:
    def __init__(self, path: str):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        # one connection shared by FastAPI's worker threads: guard every use with a lock
        self.db = sqlite3.connect(path, check_same_thread=False, timeout=30)
        self.lock = threading.Lock()
        self.db.executescript("""
            create table if not exists stock_eod (symbol text, series text, trade_date text, open real, high real,
              low real, close real, prev_close real, volume integer, turnover real,
              primary key (symbol, series, trade_date));
            create table if not exists stock_master (symbol text primary key, name text, isin text, series text,
              last_date text);
            create table if not exists index_eod (index_name text, trade_date text, close real,
              primary key (index_name, trade_date));
        """)

    def _save_day(self, stocks: list[dict], indices: list[dict]) -> None:
        self.db.executemany(
            f"insert or replace into stock_eod ({','.join(EOD_COLS)}) values ({','.join('?' * len(EOD_COLS))})",
            [tuple(r.get(c) for c in EOD_COLS) for r in stocks])
        self.db.executemany(
            "insert into stock_master values (:symbol,:name,:isin,:series,:last_date) on conflict(symbol) do update "
            "set name=excluded.name, isin=excluded.isin, series=excluded.series, last_date=excluded.last_date "
            "where excluded.last_date >= stock_master.last_date", master_rows(stocks))
        self.db.executemany("insert or replace into index_eod values (:index_name,:trade_date,:close)", indices)
        self.db.commit()

    def _search(self, q: str, limit: int = 20) -> list[dict]:
        like = f"%{q.strip()}%"
        cur = self.db.execute(
            "select symbol, name from stock_master where symbol like ? or name like ? "
            "order by (upper(symbol) = upper(?)) desc, length(symbol) limit ?", (like, like, q.strip(), limit))
        return [{"symbol": s, "name": n} for s, n in cur.fetchall()]

    def _info(self, symbol: str) -> dict | None:
        row = self.db.execute("select symbol, name, isin, series, last_date from stock_master where symbol = ?",
                              (symbol,)).fetchone()
        return dict(zip(["symbol", "name", "isin", "series", "last_date"], row)) if row else None

    def _history(self, symbol: str, series: str) -> pd.DataFrame:
        cur = self.db.execute(
            "select trade_date, close, prev_close, volume, turnover, high, low from stock_eod "
            "where symbol = ? and series = ? order by trade_date", (symbol, series))
        cols = ["trade_date", "close", "prev_close", "volume", "turnover", "high", "low"]
        return _history_frame([dict(zip(cols, r)) for r in cur.fetchall()])

    def _index_history(self, name: str = NIFTY) -> pd.Series:
        cur = self.db.execute("select trade_date, close from index_eod where index_name = ? order by trade_date",
                              (name,))
        rows = cur.fetchall()
        if not rows:
            return pd.Series(dtype=float)
        return pd.Series([c for _, c in rows], index=pd.to_datetime([d for d, _ in rows]))

    def save_day(self, *a, **k):
        with self.lock:
            return self._save_day(*a, **k)

    def search(self, *a, **k):
        with self.lock:
            return self._search(*a, **k)

    def info(self, *a, **k):
        with self.lock:
            return self._info(*a, **k)

    def history(self, *a, **k):
        with self.lock:
            return self._history(*a, **k)

    def index_history(self, *a, **k):
        with self.lock:
            return self._index_history(*a, **k)


class SupabaseStore:
    PAGE = 1000

    def __init__(self, url: str, key: str):
        self.base = f"{url}/rest/v1"
        self.headers = {"apikey": key, "Authorization": f"Bearer {key}"}

    def _client(self) -> httpx.Client:
        return httpx.Client(timeout=60, headers=self.headers)

    def _upsert(self, c: httpx.Client, table: str, rows: list[dict], conflict: str) -> None:
        for i in range(0, len(rows), self.PAGE):
            r = c.post(f"{self.base}/{table}?on_conflict={conflict}", json=rows[i:i + self.PAGE],
                       headers={"Prefer": "resolution=merge-duplicates,return=minimal"})
            r.raise_for_status()

    def _get_all(self, table: str, params: dict) -> list[dict]:
        out: list[dict] = []
        with self._client() as c:
            offset = 0
            while True:
                r = c.get(f"{self.base}/{table}", params={**params, "limit": self.PAGE, "offset": offset})
                r.raise_for_status()
                batch = r.json()
                out.extend(batch)
                if len(batch) < self.PAGE:
                    return out
                offset += self.PAGE

    def save_day(self, stocks: list[dict], indices: list[dict]) -> None:
        with self._client() as c:
            self._upsert(c, "stock_master", master_rows(stocks), "symbol")
            self._upsert(c, "stock_eod", [{k: r.get(k) for k in EOD_COLS} for r in stocks],
                         "symbol,series,trade_date")
            if indices:
                self._upsert(c, "index_eod", indices, "index_name,trade_date")

    def search(self, q: str, limit: int = 20) -> list[dict]:
        safe = "".join(ch for ch in q if ch.isalnum() or ch in " &-.")
        with self._client() as c:
            r = c.get(f"{self.base}/stock_master", params={
                "select": "symbol,name", "or": f"(symbol.ilike.*{safe}*,name.ilike.*{safe}*)",
                "order": "symbol", "limit": limit})
            r.raise_for_status()
            rows = r.json()
        rows.sort(key=lambda x: (x["symbol"].upper() != q.strip().upper(), len(x["symbol"])))
        return rows

    def info(self, symbol: str) -> dict | None:
        rows = self._get_all("stock_master", {"select": "*", "symbol": f"eq.{symbol}"})
        return rows[0] if rows else None

    def history(self, symbol: str, series: str) -> pd.DataFrame:
        return _history_frame(self._get_all("stock_eod", {
            "select": "trade_date,close,prev_close,volume,turnover,high,low",
            "symbol": f"eq.{symbol}", "series": f"eq.{series}", "order": "trade_date"}))

    def index_history(self, name: str = NIFTY) -> pd.Series:
        rows = self._get_all("index_eod", {"select": "trade_date,close", "index_name": f"eq.{name}",
                                           "order": "trade_date"})
        if not rows:
            return pd.Series(dtype=float)
        return pd.Series([float(r["close"]) for r in rows], index=pd.to_datetime([r["trade_date"] for r in rows]))


@lru_cache
def get_store():
    s = get_settings()
    if s.supabase_url and s.supabase_service_role_key:
        return SupabaseStore(s.supabase_url, s.supabase_service_role_key)
    return SqliteStore(s.local_db_path)
