import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import mf_data, news
from app.services.screener import compute_all
from tests.test_stocks import store  # noqa: F401  (fixture: temp SQLite with ALPHA/BETA)

client = TestClient(app)

GDELT_SAMPLE = {"articles": [
    {"url": "https://example.in/a", "title": "Reliance  shares rise after results", "seendate": "20261212T013000Z",
     "domain": "example.in", "language": "English", "socialimage": ""},
    {"url": "https://example.in/b", "title": "Reliance shares rise after results", "seendate": "20261212T013000Z",
     "domain": "dup.in", "language": "English"},
    {"url": "https://example.in/c", "title": "रिलायंस", "seendate": "20261212T013000Z", "domain": "hi.in",
     "language": "Hindi"},
    {"url": "ftp://bad", "title": "bad", "seendate": "x", "language": "English"},
]}


def test_parse_gdelt_dedupes_and_keeps_english():
    items = news.parse_articles(GDELT_SAMPLE)
    assert len(items) == 1
    assert items[0]["title"] == "Reliance shares rise after results"
    assert items[0]["published_at"].startswith("2026-12-12T01:30")


def test_company_query():
    assert news.company_query("RELIANCE INDUSTRIES LTD", "RELIANCE").startswith('"reliance"') or \
        news.company_query("RELIANCE INDUSTRIES LTD", "RELIANCE").startswith('"reliance share"')
    assert news.company_query("HDFC BANK LTD", "HDFCBANK").startswith('"hdfc bank"')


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
    store.save_news("ALPHA", news.parse_articles(GDELT_SAMPLE))
    r = client.get("/news?symbol=alpha&summary=false")
    assert r.status_code == 200 and len(r.json()["items"]) == 1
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
