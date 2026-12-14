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
