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
from app.services.supabase_rest import check, server_headers

NIFTY = "Nifty 50"
METRIC_COLS = ["symbol", "name", "series", "as_of", "last_close", "ret_3m", "ret_1y", "volatility_1y", "beta_1y",
               "max_drawdown_1y", "from_high", "avg_turnover", "risk_level", "risk_score"]
# numeric columns the screener can filter with <col>_min / <col>_max
SCREEN_FILTERS = {c: True for c in ["ret_3m", "ret_1y", "volatility_1y", "beta_1y", "max_drawdown_1y",
                                    "from_high", "avg_turnover", "last_close"]}
DAY_COLS = ["symbol", "series", "trade_date", "close", "prev_close", "high", "low", "volume", "turnover"]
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
            create table if not exists news_items (topic text, url text, title text, source text,
              published_at text, image text, primary key (topic, url));
            create table if not exists stock_metrics (symbol text primary key, name text, series text,
              as_of text, last_close real, ret_3m real, ret_1y real, volatility_1y real, beta_1y real,
              max_drawdown_1y real, from_high real, avg_turnover real, risk_level text, risk_score integer);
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

    def _master_all(self) -> list[dict]:
        cur = self.db.execute("select symbol, name, series from stock_master")
        return [{"symbol": a, "name": b, "series": c} for a, b, c in cur.fetchall()]

    def _latest_close(self, symbols: list[str]) -> dict[str, dict]:
        out = {}
        for sym in symbols:
            row = self.db.execute(
                "select e.trade_date, e.close from stock_eod e join stock_master m on m.symbol = e.symbol "
                "and m.series = e.series where e.symbol = ? order by e.trade_date desc limit 1", (sym,)).fetchone()
            if row:
                out[sym] = {"date": row[0], "close": row[1]}
        return out

    def _top_symbols(self, n: int) -> list[dict]:
        last = self.db.execute("select max(trade_date) from stock_eod").fetchone()[0]
        cur = self.db.execute(
            "select e.symbol, m.name from stock_eod e join stock_master m on m.symbol = e.symbol "
            "where e.trade_date = ? and e.series = 'EQ' order by e.turnover desc limit ?", (last, n))
        return [{"symbol": a, "name": b} for a, b in cur.fetchall()]

    def _save_news(self, topic: str, items: list[dict]) -> None:
        self.db.execute("delete from news_items where topic = ?", (topic,))
        self.db.executemany(
            "insert or replace into news_items values (?,?,?,?,?,?)",
            [(topic, i["url"], i["title"], i.get("source"), i.get("published_at"), i.get("image")) for i in items])
        self.db.commit()

    def _get_news(self, topic: str, limit: int = 12) -> list[dict]:
        cur = self.db.execute("select title, url, source, published_at, image from news_items where topic = ? "
                              "order by published_at desc limit ?", (topic, limit))
        cols = ["title", "url", "source", "published_at", "image"]
        return [dict(zip(cols, r)) for r in cur.fetchall()]

    def _eod_since(self, start: str) -> pd.DataFrame:
        return pd.read_sql_query(
            "select e.symbol, e.trade_date, e.close, e.prev_close, e.turnover from stock_eod e "
            "join stock_master m on m.symbol = e.symbol and m.series = e.series "
            "where e.trade_date >= ? order by e.symbol, e.trade_date", self.db, params=(start,))

    def _latest_day(self) -> list[dict]:
        last = self.db.execute("select max(trade_date) from stock_eod").fetchone()[0]
        cur = self.db.execute(
            f"select {','.join('e.' + c for c in DAY_COLS)}, m.name from stock_eod e join stock_master m "
            "on m.symbol = e.symbol and m.series = e.series where e.trade_date = ?", (last,))
        return [dict(zip(DAY_COLS + ["name"], r)) for r in cur.fetchall()]

    def _index_latest(self) -> list[dict]:
        dates = [r[0] for r in self.db.execute(
            "select distinct trade_date from index_eod order by trade_date desc limit 2").fetchall()]
        cur = self.db.execute(
            f"select index_name, trade_date, close from index_eod where trade_date in ({','.join('?' * len(dates))})",
            dates)
        return [{"index_name": a, "trade_date": b, "close": c} for a, b, c in cur.fetchall()]

    def _index_dates(self) -> list[str]:
        return [r[0] for r in self.db.execute(
            "select trade_date from index_eod where index_name = ? order by trade_date", (NIFTY,)).fetchall()]

    def _index_on(self, dates: list[str]) -> list[dict]:
        if not dates:
            return []
        cur = self.db.execute(
            f"select index_name, trade_date, close from index_eod where trade_date in ({','.join('?' * len(dates))})",
            dates)
        return [{"index_name": a, "trade_date": b, "close": c} for a, b, c in cur.fetchall()]

    def _metrics_for(self, symbols: list[str]) -> list[dict]:
        if not symbols:
            return []
        cur = self.db.execute(f"select {','.join(METRIC_COLS)} from stock_metrics where symbol in "
                              f"({','.join('?' * len(symbols))})", symbols)
        return [dict(zip(METRIC_COLS, r)) for r in cur.fetchall()]

    def _save_metrics(self, rows: list[dict]) -> None:
        cols = METRIC_COLS
        self.db.executemany(
            f"insert or replace into stock_metrics ({','.join(cols)}) values ({','.join('?' * len(cols))})",
            [tuple(r.get(c) for c in cols) for r in rows])
        self.db.commit()

    def _query_metrics(self, f: dict) -> list[dict]:
        where, args = ["1=1"], []
        for col, op in SCREEN_FILTERS.items():
            for suffix, sql_op in (("min", ">="), ("max", "<=")):
                key = f"{col}_{suffix}"
                if f.get(key) is not None and op:
                    where.append(f"{col} {sql_op} ?")
                    args.append(f[key])
        if f.get("risk"):
            where.append(f"risk_level in ({','.join('?' * len(f['risk']))})")
            args += f["risk"]
        sort = f.get("sort") if f.get("sort") in METRIC_COLS else "avg_turnover"
        direction = "asc" if f.get("asc") else "desc"
        cur = self.db.execute(
            f"select {','.join(METRIC_COLS)} from stock_metrics where {' and '.join(where)} "
            f"order by {sort} is null, {sort} {direction} limit ?", (*args, int(f.get("limit", 50))))
        return [dict(zip(METRIC_COLS, r)) for r in cur.fetchall()]

    def latest_day(self, *a, **k):
        with self.lock:
            return self._latest_day(*a, **k)

    def index_latest(self, *a, **k):
        with self.lock:
            return self._index_latest(*a, **k)

    def index_dates(self, *a, **k):
        with self.lock:
            return self._index_dates(*a, **k)

    def index_on(self, *a, **k):
        with self.lock:
            return self._index_on(*a, **k)

    def metrics_for(self, *a, **k):
        with self.lock:
            return self._metrics_for(*a, **k)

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

    def master_all(self, *a, **k):
        with self.lock:
            return self._master_all(*a, **k)

    def latest_close(self, *a, **k):
        with self.lock:
            return self._latest_close(*a, **k)

    def top_symbols(self, *a, **k):
        with self.lock:
            return self._top_symbols(*a, **k)

    def save_news(self, *a, **k):
        with self.lock:
            return self._save_news(*a, **k)

    def get_news(self, *a, **k):
        with self.lock:
            return self._get_news(*a, **k)

    def eod_since(self, *a, **k):
        with self.lock:
            return self._eod_since(*a, **k)

    def save_metrics(self, *a, **k):
        with self.lock:
            return self._save_metrics(*a, **k)

    def query_metrics(self, *a, **k):
        with self.lock:
            return self._query_metrics(*a, **k)


class SupabaseStore:
    PAGE = 1000

    def __init__(self, url: str, key: str):
        self.base = f"{url}/rest/v1"
        self.headers = server_headers(key)

    def _client(self) -> httpx.Client:
        return httpx.Client(timeout=60, headers=self.headers)

    def _upsert(self, c: httpx.Client, table: str, rows: list[dict], conflict: str) -> None:
        for i in range(0, len(rows), self.PAGE):
            r = c.post(f"{self.base}/{table}?on_conflict={conflict}", json=rows[i:i + self.PAGE],
                       headers={"Prefer": "resolution=merge-duplicates,return=minimal"})
            check(r)

    def _get_all(self, table: str, params: dict) -> list[dict]:
        out: list[dict] = []
        with self._client() as c:
            offset = 0
            while True:
                r = c.get(f"{self.base}/{table}", params={**params, "limit": self.PAGE, "offset": offset})
                check(r)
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
            check(r)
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

    def master_all(self) -> list[dict]:
        return self._get_all("stock_master", {"select": "symbol,name,series", "order": "symbol"})

    def latest_close(self, symbols: list[str]) -> dict[str, dict]:
        out = {}
        with self._client() as c:
            for sym in symbols:
                info = self.info(sym)
                if not info:
                    continue
                r = c.get(f"{self.base}/stock_eod", params={
                    "select": "trade_date,close", "symbol": f"eq.{sym}", "series": f"eq.{info['series']}",
                    "order": "trade_date.desc", "limit": 1})
                check(r)
                rows = r.json()
                if rows:
                    out[sym] = {"date": rows[0]["trade_date"], "close": float(rows[0]["close"])}
        return out

    def top_symbols(self, n: int) -> list[dict]:
        with self._client() as c:
            r = c.get(f"{self.base}/stock_eod", params={"select": "trade_date", "order": "trade_date.desc", "limit": 1})
            check(r)
            last = r.json()[0]["trade_date"]
            r = c.get(f"{self.base}/stock_eod", params={
                "select": "symbol,turnover", "trade_date": f"eq.{last}", "series": "eq.EQ",
                "order": "turnover.desc.nullslast", "limit": n})
            check(r)
            syms = [x["symbol"] for x in r.json()]
            names = {}
            if syms:
                r = c.get(f"{self.base}/stock_master", params={
                    "select": "symbol,name", "symbol": f"in.({','.join(chr(34) + x + chr(34) for x in syms)})"})
                check(r)
                names = {x["symbol"]: x["name"] for x in r.json()}
        return [{"symbol": x, "name": names.get(x)} for x in syms]

    def save_news(self, topic: str, items: list[dict]) -> None:
        with self._client() as c:
            r = c.delete(f"{self.base}/news_items", params={"topic": f"eq.{topic}"})
            check(r)
            self._upsert(c, "news_items", [{"topic": topic, **{k: i.get(k) for k in
                         ("url", "title", "source", "published_at", "image")}} for i in items], "topic,url")

    def get_news(self, topic: str, limit: int = 12) -> list[dict]:
        with self._client() as c:
            r = c.get(f"{self.base}/news_items", params={
                "select": "title,url,source,published_at,image", "topic": f"eq.{topic}",
                "order": "published_at.desc.nullslast", "limit": limit})
            check(r)
            return r.json()

    def eod_since(self, start: str) -> pd.DataFrame:
        """All EOD rows since `start`, fetched one trading day at a time (cheap pagination)."""
        dates = [r["trade_date"] for r in self._get_all("index_eod", {
            "select": "trade_date", "index_name": f"eq.{NIFTY}", "trade_date": f"gte.{start}", "order": "trade_date"})]
        frames = []
        for d in dates:
            rows = self._get_all("stock_eod", {"select": "symbol,series,trade_date,close,prev_close,turnover",
                                               "trade_date": f"eq.{d}", "order": "symbol"})
            if rows:
                frames.append(pd.DataFrame(rows))
        if not frames:
            return pd.DataFrame(columns=["symbol", "trade_date", "close", "prev_close", "turnover"])
        df = pd.concat(frames, ignore_index=True)
        master = pd.DataFrame(self._get_all("stock_master", {"select": "symbol,series"}))
        df = df.merge(master, on=["symbol", "series"])
        return df.drop(columns=["series"]).sort_values(["symbol", "trade_date"])

    def _last_dates(self, n: int) -> list[str]:
        with self._client() as c:
            r = c.get(f"{self.base}/index_eod", params={"select": "trade_date", "index_name": f"eq.{NIFTY}",
                                                        "order": "trade_date.desc", "limit": n})
            check(r)
            return [x["trade_date"] for x in r.json()]

    def latest_day(self) -> list[dict]:
        last = self._last_dates(1)
        if not last:
            return []
        rows = self._get_all("stock_eod", {"select": ",".join(DAY_COLS), "trade_date": f"eq.{last[0]}",
                                           "order": "symbol"})
        master = {(m["symbol"], m["series"]): m.get("name") for m in self.master_all()}
        return [{**r, "name": master[(r["symbol"], r["series"])]} for r in rows if (r["symbol"], r["series"]) in master]

    def index_latest(self) -> list[dict]:
        dates = self._last_dates(2)
        if not dates:
            return []
        return self._get_all("index_eod", {"select": "index_name,trade_date,close",
                                           "trade_date": f"in.({','.join(dates)})", "order": "index_name"})

    def index_dates(self) -> list[str]:
        return [r["trade_date"] for r in self._get_all("index_eod", {
            "select": "trade_date", "index_name": f"eq.{NIFTY}", "order": "trade_date"})]

    def index_on(self, dates: list[str]) -> list[dict]:
        if not dates:
            return []
        return self._get_all("index_eod", {"select": "index_name,trade_date,close",
                                           "trade_date": f"in.({','.join(dates)})", "order": "index_name,trade_date"})

    def metrics_for(self, symbols: list[str]) -> list[dict]:
        if not symbols:
            return []
        quoted = ",".join('"' + s.replace('"', "") + '"' for s in symbols)
        return self._get_all("stock_metrics", {"select": ",".join(METRIC_COLS), "symbol": f"in.({quoted})"})

    def save_metrics(self, rows: list[dict]) -> None:
        with self._client() as c:
            self._upsert(c, "stock_metrics", [{k: r.get(k) for k in METRIC_COLS} for r in rows], "symbol")

    def query_metrics(self, f: dict) -> list[dict]:
        params: dict = {"select": ",".join(METRIC_COLS), "limit": int(f.get("limit", 50))}
        ands = []
        for col in SCREEN_FILTERS:
            if f.get(f"{col}_min") is not None:
                ands.append(f"{col}.gte.{float(f[col + '_min'])}")
            if f.get(f"{col}_max") is not None:
                ands.append(f"{col}.lte.{float(f[col + '_max'])}")
        if ands:
            params["and"] = f"({','.join(ands)})"
        if f.get("risk"):
            params["risk_level"] = f"in.({','.join(f['risk'])})"
        sort = f.get("sort") if f.get("sort") in METRIC_COLS else "avg_turnover"
        params["order"] = f"{sort}.{'asc' if f.get('asc') else 'desc'}.nullslast"
        with self._client() as c:
            r = c.get(f"{self.base}/stock_metrics", params=params)
            check(r)
            return r.json()


@lru_cache
def get_store():
    s = get_settings()
    if s.supabase_url and s.supabase_service_role_key:
        return SupabaseStore(s.supabase_url, s.supabase_service_role_key)
    return SqliteStore(s.local_db_path)
