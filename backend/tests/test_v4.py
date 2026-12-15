import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import mf_data, news
from app.services.screener import compute_all
from tests.test_stocks import store  # noqa: F401  (fixture: temp SQLite with ALPHA/BETA)

client = TestClient(app)

RSS_SAMPLE = b"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>Markets</title>
<item><title><![CDATA[Reliance  shares rise after <b>results</b>]]></title><link>https://example.in/a</link>
<pubDate>Sun, 13 Dec 2026 14:48:40 +0530</pubDate><media:content url="https://img.example.in/a.jpg"/></item>
<item><title>Reliance shares rise after results</title><link>https://example.in/b</link>
<pubDate>Sun, 13 Dec 2026 10:00:00 +0530</pubDate></item>
<item><title>TCS and Infosys lead IT rally; HDFC Bank slips</title><link>https://example.in/c</link>
<pubDate>Sat, 12 Dec 2026 09:00:00 GMT</pubDate></item>
<item><title>no link</title></item>
<item><title>bad link</title><link>ftp://bad</link></item>
</channel></rss>"""


def test_parse_feed_cleans_and_dedupes():
    items = news.parse_feed(RSS_SAMPLE, "Example")
    assert len(items) == 3
    assert items[0]["title"] == "Reliance shares rise after results"
    assert items[0]["published_at"] == "2026-12-13T09:18:40+00:00"
    assert items[0]["image"] == "https://img.example.in/a.jpg" and items[0]["source"] == "Example"
    uniq = news.dedupe(items)
    assert [i["url"] for i in uniq] == ["https://example.in/a", "https://example.in/c"]


def test_parse_feed_rejects_entity_bombs():
    bomb = b'<?xml version="1.0"?><!DOCTYPE r [<!ENTITY a "aaaa"><!ENTITY b "&a;&a;">]><rss><channel>' \
           b'<item><title>&b;</title><link>https://x.in</link></item></channel></rss>'
    with pytest.raises(Exception):
        news.parse_feed(bomb, "x")


def test_tag_companies_matches_names_not_generic_words():
    items = news.dedupe(news.parse_feed(RSS_SAMPLE, "Example"))
    companies = [{"symbol": "RELIANCE", "name": "RELIANCE INDUSTRIES LTD"}, {"symbol": "TCS", "name": "TATA CONSULTANCY SERV LT"},
                 {"symbol": "INFY", "name": "INFOSYS LIMITED"}, {"symbol": "HDFCBANK", "name": "HDFC BANK LTD"},
                 {"symbol": "TATAMOTORS", "name": "TATA MOTORS LIMITED"}, {"symbol": "ITC", "name": "ITC LTD"}]
    tagged = news.tag_companies(items, companies)
    assert "TATAMOTORS" not in tagged and "ITC" not in tagged   # "Tata" alone is too generic
    assert {"TCS", "INFY", "HDFCBANK"} <= set(tagged)
    # "reliance" alone is generic (several groups), so only "reliance industries" or the symbol would match
    assert "RELIANCE" not in tagged


def test_recent_drops_old_items():
    from datetime import datetime, timezone
    items = news.parse_feed(RSS_SAMPLE, "Example")
    now = datetime(2026, 12, 14, tzinfo=timezone.utc)
    assert len(news.recent(items, 1, now)) == 2


def test_screener_compute_and_query(store):  # noqa: F811
    eod = store.eod_since("2000-01-01")
    rows = compute_all(eod, store.index_history(), {r["symbol"]: (r["name"], r["series"]) for r in store.master_all()})
    assert {r["symbol"] for r in rows} == {"ALPHA", "BETA"}
    store.save_metrics(rows)
    r = client.get("/screener?sort=beta_1y&asc=true")
    assert r.status_code == 200
    syms = [x["symbol"] for x in r.json()["results"]]
    assert syms == ["BETA", "ALPHA"]  # BETA has the lower beta
    r = client.get("/screener?beta_1y_min=1.0")
    assert [x["symbol"] for x in r.json()["results"]] == ["ALPHA"]
    assert client.get("/screener?sort=drop_table").status_code == 422


def test_news_endpoint_from_store(store):  # noqa: F811
    store.save_news("ALPHA", news.dedupe(news.parse_feed(RSS_SAMPLE, "Example")))
    r = client.get("/news?symbol=alpha&summary=false")
    assert r.status_code == 200 and len(r.json()["items"]) == 2
    assert client.get("/news?symbol=bad$").status_code == 422


def test_portfolio_value(store, monkeypatch):  # noqa: F811
    idx = pd.bdate_range("2025-01-01", periods=400)
    nav = pd.Series([10 + i * 0.01 for i in range(400)], index=idx)

    async def fake(code):
        return {"scheme_name": "Test Fund"}, nav
    monkeypatch.setattr(mf_data, "scheme_history", fake)
    import app.routers.portfolio as p
    monkeypatch.setattr(p, "get_store", lambda: store)
    body = {"holdings": [
        {"kind": "stock", "ref": "ALPHA", "qty": 10, "avg_price": 100},
        {"kind": "mf", "ref": "123", "qty": 100, "avg_price": 10},
        {"kind": "stock", "ref": "NOPE", "qty": 1, "avg_price": 1},
    ]}
    r = client.post("/portfolio/value", json=body)
    assert r.status_code == 200
    d = r.json()
    assert d["holdings"][2]["error"]
    assert d["totals"]["invested"] == pytest.approx(2000)
    assert sum(d["allocation"].values()) == pytest.approx(1)
    assert d["risk"]["level"] in {"Low", "Medium", "High"}
    assert d["chart"]


def test_portfolio_rejects_bad_mf_code():
    r = client.post("/portfolio/value", json={"holdings": [{"kind": "mf", "ref": "abc", "qty": 1, "avg_price": 1}]})
    assert r.status_code == 422


def test_response_cache_reuses_result_and_skips_errors():
    import asyncio
    from app.services.respcache import cached
    calls = []

    @cached(60)
    async def f(x):
        calls.append(x)
        if x < 0:
            raise ValueError("bad")
        return x * 2

    assert asyncio.run(f(2)) == 4 and asyncio.run(f(2)) == 4 and calls == [2]
    for _ in range(2):
        with pytest.raises(ValueError):
            asyncio.run(f(-1))
    assert calls == [2, -1, -1]


def test_markets_pure_functions():
    from app.services import markets
    rows = [{"index_name": "Nifty 50", "trade_date": "2026-12-10", "close": 100.0},
            {"index_name": "Nifty 50", "trade_date": "2026-12-11", "close": 102.0},
            {"index_name": "Nifty IT", "trade_date": "2026-12-11", "close": 50.0}]
    m = markets.index_moves(rows, ["Nifty 50", "Nifty IT", "Missing"])
    assert m[0]["change"] == 2.0 and abs(m[0]["change_pct"] - 0.02) < 1e-12
    assert m[1]["change_pct"] is None and len(m) == 2
    day = [{"symbol": s, "series": "EQ", "close": c, "prev_close": 100.0, "turnover": t, "trade_date": "d"}
           for s, c, t in (("UP", 110.0, 1e9), ("DOWN", 90.0, 1e9), ("TINY", 150.0, 1e5), ("FLAT", 100.0, 2e9))]
    mv = markets.movers(markets.quote_rows(day))
    assert [q["symbol"] for q in mv["gainers"]][:1] == ["UP"]          # TINY is too illiquid to list
    assert mv["losers"][0]["symbol"] == "DOWN" and mv["most_active"][0]["symbol"] == "FLAT"
    assert mv["breadth"] == {"advances": 2, "declines": 1, "unchanged": 1}


def test_markets_and_quotes_endpoints(store):  # noqa: F811
    eod = store.eod_since("2000-01-01")
    store.save_metrics(compute_all(eod, store.index_history(), {r["symbol"]: (r["name"], r["series"])
                                                                 for r in store.master_all()}))
    r = client.get("/markets/overview")
    assert r.status_code == 200
    body = r.json()
    assert body["indices"][0]["name"] == "Nifty 50" and body["indices"][0]["chart"]
    assert body["breadth"]["advances"] + body["breadth"]["declines"] + body["breadth"]["unchanged"] == 2
    q = client.get("/stocks/quotes?symbols=alpha,NOPE").json()["results"]
    assert q[0]["symbol"] == "ALPHA" and q[0]["change_pct"] is not None and q[0]["ret_1y"] is not None
    assert q[1]["error"] == "Not found"


def test_period_dates_and_index_table():
    from app.services import markets
    dates = [d.date().isoformat() for d in pd.bdate_range("2021-01-01", "2026-12-11")]
    pdates = markets.period_dates(dates)
    assert pdates["now"] == "2026-12-11" and pdates["1d"] == "2026-12-10"
    assert pdates["1y"] <= "2025-12-11" and pdates["5y"] <= "2021-12-11"
    rows = [{"index_name": "X", "trade_date": pdates[k], "close": v}
            for k, v in (("now", 121.0), ("1d", 120.0), ("1y", 110.0), ("3y", 100.0 / 1.21 * 1.21 ** 0))]
    rows[-1]["close"] = 121.0 / 1.1 ** 3  # 10% a year over 3 years
    t = markets.index_table(rows, pdates)
    assert abs(t[0]["returns"]["1y"] - 0.1) < 1e-9 and abs(t[0]["returns"]["3y"] - 0.1) < 1e-9
    assert t[0]["returns"]["5y"] is None


def test_fx_table_and_etf_kind():
    from app.services import markets
    series = {"2025-12-01": {"USD": 1 / 80}, "2026-11-10": {"USD": 1 / 86}, "2026-12-10": {"USD": 1 / 87.5},
              "2026-12-11": {"USD": 1 / 88}}
    as_of, rows, chart = markets.fx_table(series)
    usd = rows[0]
    assert as_of == "2026-12-11" and usd["code"] == "USD" and abs(usd["inr"] - 88) < 1e-9
    assert abs(usd["change_1y"] - 0.1) < 1e-9 and abs(usd["change_1d"] - (88 / 87.5 - 1)) < 1e-9
    assert chart[-1]["v"] in (87.5, 88.0)
    assert markets.etf_kind("GOLDBEES", "NIP IND ETF GOLD BEES") == "Gold"
    assert markets.etf_kind("NIFTYBEES", "NIP IND ETF NIFTY BEES") == "Equity index"
    assert markets.etf_kind("LIQUIDBEES", "NIP IND ETF LIQUID BEES") == "Liquid / money market"


def test_indices_endpoint(store):  # noqa: F811
    r = client.get("/markets/indices?group=broad")
    assert r.status_code == 200 and r.json()["indices"][0]["name"] == "Nifty 50"
    assert client.get("/markets/indices?group=evil").status_code == 422


def test_news_categories(store):  # noqa: F811
    store.save_news("cat:economy", news.dedupe(news.parse_feed(RSS_SAMPLE, "Example")))
    r = client.get("/news?category=economy&summary=false")
    assert r.status_code == 200 and len(r.json()["items"]) == 2 and "economy" in r.json()["categories"]
    assert client.get("/news?category=nope").status_code == 422


def test_eur_base_conversion_keeps_precision():
    from app.services import markets
    out = markets.eur_to_inr_base({"2026-12-11": {"INR": 100.37, "USD": 1.0861}})
    _, rows, _ = markets.fx_table(out)
    by = {r["code"]: r["inr"] for r in rows}
    assert abs(by["EUR"] - 100.37) < 1e-9 and abs(by["USD"] - 100.37 / 1.0861) < 1e-9


def test_health_supports_head_for_uptime_pingers():
    from fastapi.testclient import TestClient
    from app.main import app
    c = TestClient(app)
    assert c.get("/health").json() == {"ok": True}
    r = c.head("/health")
    assert r.status_code == 200 and r.content == b""
