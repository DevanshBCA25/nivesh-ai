import io
import zipfile
from datetime import date

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import metrics, nse_data, stock_store
from app.services.stock_store import NIFTY, SqliteStore

BHAV_HEADER = ("TradDt,BizDt,Sgmt,Src,FinInstrmTp,FinInstrmId,ISIN,TckrSymb,SctySrs,XpryDt,FininstrmActlXpryDt,"
               "StrkPric,OptnTp,FinInstrmNm,OpnPric,HghPric,LwPric,ClsPric,LastPric,PrvsClsgPric,UndrlygPric,"
               "SttlmPric,OpnIntrst,ChngInOpnIntrst,TtlTradgVol,TtlTrfVal,TtlNbOfTxsExctd,SsnId,NewBrdLotQty,Rmks,"
               "Rsvd1,Rsvd2,Rsvd3,Rsvd4")
BHAV = BHAV_HEADER + """
2026-12-11,2026-12-11,CM,NSE,STK,2885,INE002A01018,RELIANCE,EQ,,,,,RELIANCE INDUSTRIES LTD,1500.00,1520.50,1490.10,1510.25,1511.00,1498.00,,1510.25,,,5000000,7551250000.00,120000,F1,1,,,,,
2026-12-11,2026-12-11,CM,NSE,STK,9999,INE999Z01011,SOMEBOND,N1,,,,,SOME BOND,100,100,100,100,100,100,,100,,,10,1000,1,F1,1,,,,,
"""
INDEX_CSV = """Index Name,Index Date,Open Index Value,High Index Value,Low Index Value,Closing Index Value,Points Change,Change(%),Volume,Turnover (Rs. Cr.),P/E,P/B,Div Yield
Nifty 50,11-12-2026,24000.10,24100.00,23900.00,24050.55,50.2,0.21,1000,2000,22.1,3.5,1.2
Nifty Bank,11-12-2026,51000,51200,50800,51100,10,0.02,100,200,15,2,1
"""


def test_parse_bhavcopy_keeps_equity_only():
    rows = nse_data.parse_bhavcopy(BHAV)
    assert len(rows) == 1
    r = rows[0]
    assert r["symbol"] == "RELIANCE" and r["series"] == "EQ" and r["trade_date"] == "2026-12-11"
    assert r["close"] == 1510.25 and r["prev_close"] == 1498.0 and r["volume"] == 5_000_000


def test_parse_index_close():
    rows = nse_data.parse_index_close(INDEX_CSV)
    assert {"index_name": "Nifty 50", "trade_date": "2026-12-11", "close": 24050.55} in rows


def test_unzip_first_csv():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("BhavCopy.csv", BHAV)
    assert "RELIANCE" in nse_data.unzip_first_csv(buf.getvalue())


def test_split_adjustment():
    idx = pd.date_range("2024-01-01", periods=4)
    close = pd.Series([100.0, 102.0, 51.0, 52.0], index=idx)
    prev = pd.Series([None, 100.0, 51.0, 51.0], index=idx)  # ex-date: NSE shows adjusted prev close 51
    adj = metrics.adjust_for_corporate_actions(close, prev)
    assert list(adj.round(2)) == [50.0, 51.0, 51.0, 52.0]


def test_no_adjustment_on_normal_days():
    idx = pd.date_range("2024-01-01", periods=3)
    close = pd.Series([100.0, 103.0, 99.0], index=idx)
    prev = pd.Series([None, 100.0, 103.0], index=idx)
    assert list(metrics.adjust_for_corporate_actions(close, prev)) == [100.0, 103.0, 99.0]


def _market(n=800, seed=3):
    idx = pd.bdate_range("2023-09-01", periods=n)
    rng = np.random.default_rng(seed)
    m = rng.normal(0.0004, 0.01, n)
    return idx, m, rng


def test_beta_recovers_true_beta():
    idx, m, rng = _market()
    s = 1.5 * m + rng.normal(0, 0.005, len(m))
    index = pd.Series(100 * np.cumprod(1 + m), index=idx)
    stock = pd.Series(50 * np.cumprod(1 + s), index=idx)
    assert metrics.beta(stock, index, 1) == pytest.approx(1.5, abs=0.15)


def test_range_52w():
    s = pd.Series([10, 20, 15.0], index=pd.date_range("2026-01-01", periods=3))
    r = metrics.range_52w(s)
    assert r["high"] == 20 and r["low"] == 10 and r["from_high"] == pytest.approx(-0.25) and r["position"] == 0.5


def test_stock_risk_level():
    assert metrics.stock_risk_level(0.15, -0.2, 0.7)["level"] == "Low"
    assert metrics.stock_risk_level(0.55, -0.7, 1.6)["level"] == "High"


@pytest.fixture
def store(tmp_path, monkeypatch):
    st = SqliteStore(str(tmp_path / "t.db"))
    idx, m, rng = _market()
    nifty = 20000 * np.cumprod(1 + m)
    for sym, b, start in (("ALPHA", 1.4, 500.0), ("BETA", 0.6, 80.0)):
        px = start * np.cumprod(1 + b * m + rng.normal(0, 0.006, len(m)))
        if sym == "ALPHA":  # 1:1 bonus in the middle: raw price halves
            px[400:] = px[400:] / 2
        rows, idx_rows = [], []
        for i, d in enumerate(idx):
            prev = px[i - 1] if i else None
            if sym == "ALPHA" and i == 400:
                prev = px[i - 1] / 2
            rows.append({"symbol": sym, "series": "EQ", "trade_date": d.date().isoformat(), "close": float(px[i]),
                         "prev_close": prev, "volume": 100000, "turnover": 5e8, "name": f"{sym} LTD",
                         "isin": "X", "open": None, "high": None, "low": None})
            idx_rows.append({"index_name": NIFTY, "trade_date": d.date().isoformat(), "close": float(nifty[i])})
        st.save_day(rows, idx_rows)
    monkeypatch.setattr(stock_store, "get_store", lambda: st)
    import app.routers.markets as rmk
    import app.routers.news as rn
    import app.routers.portfolio as rp
    import app.routers.screener as rs
    import app.routers.stocks as r
    for mod in (r, rn, rp, rs, rmk):
        monkeypatch.setattr(mod, "get_store", lambda: st)
    return st


def test_sqlite_store_search_and_history(store):
    assert store.search("alp")[0]["symbol"] == "ALPHA"
    h = store.history("ALPHA", "EQ")
    assert len(h) == 800 and h.index.is_monotonic_increasing
    assert not store.index_history().empty


client = TestClient(app)


def test_stock_report_endpoint(store):
    r = client.get("/stocks/alpha")
    assert r.status_code == 200
    b = r.json()
    assert b["symbol"] == "ALPHA" and b["risk"]["level"] in {"Low", "Medium", "High"}
    assert b["beta_1y"] == pytest.approx(1.4, abs=0.3)
    # bonus adjusted: no fake -50% crash in the drawdown
    assert b["max_drawdown"] > -0.45
    assert b["disclaimer"] and b["ai"]["source"] == "rules"
    text = " ".join(b["positives"] + b["watch_points"] + [b["ai"]["text"]]).lower()
    assert "kharido" not in text and "buy" not in text


def test_stock_404_and_bad_symbol(store):
    assert client.get("/stocks/NOPE").status_code == 404
    assert client.get("/stocks/bad$sym").status_code == 422


def test_compare_endpoint(store):
    r = client.get("/stocks/compare?symbols=ALPHA,BETA&years=1")
    assert r.status_code == 200
    b = r.json()
    assert [s["symbol"] for s in b["stocks"]] == ["ALPHA", "BETA"]
    assert b["chart"] and b["chart"][0]["ALPHA"] == pytest.approx(100, abs=5)


def test_compare_needs_two(store):
    assert client.get("/stocks/compare?symbols=ALPHA").status_code == 422


def test_daterange_skips_weekends():
    from scripts.ingest_nse import daterange
    days = list(daterange(date(2026, 12, 11), date(2026, 12, 14)))  # Fri..Mon
    assert [d.weekday() for d in days] == [4, 0]
