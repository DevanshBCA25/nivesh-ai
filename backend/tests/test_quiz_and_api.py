import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import mf_data, risk_quiz

client = TestClient(app)


def all_answers(idx):
    return {q["id"]: idx for q in risk_quiz.QUESTIONS}


def test_quiz_profiles():
    assert risk_quiz.score_answers(all_answers(0))["profile"] == "Conservative"
    assert risk_quiz.score_answers(all_answers(3))["profile"] == "Aggressive"


def test_quiz_short_horizon_caps_profile():
    a = all_answers(3)
    a["horizon"] = 0
    assert risk_quiz.score_answers(a)["profile"] == "Conservative"


def test_quiz_missing_answer_is_422():
    r = client.post("/quiz/score", json={"answers": {"age": 1}})
    assert r.status_code == 422


def test_quiz_endpoint():
    assert len(client.get("/quiz/questions").json()["questions"]) == len(risk_quiz.QUESTIONS)
    r = client.post("/quiz/score", json={"answers": all_answers(2)})
    assert r.status_code == 200 and r.json()["profile"] in {"Moderate", "Aggressive"}


def test_parse_amfi():
    text = """Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Net Asset Value;Date

Open Ended Schemes(Equity Scheme - Large Cap Fund)

Axis Mutual Fund

120465;INF846K01DP8;-;Axis Large Cap Fund - Direct Plan - Growth;62.1200;11-Dec-2026
"""
    rows = mf_data.parse_amfi_navall(text)
    assert len(rows) == 1
    r = rows[0]
    assert r["scheme_code"] == 120465 and r["nav"] == 62.12
    assert r["amc"] == "Axis Mutual Fund" and "Large Cap" in r["category"]


@pytest.fixture
def fake_history(monkeypatch):
    idx = pd.bdate_range("2017-01-02", "2026-12-11")
    rng = np.random.default_rng(1)
    nav = pd.Series(20 * np.cumprod(1 + 0.0005 + rng.normal(0, 0.009, len(idx))), index=idx)

    async def fake(code):
        return {"scheme_name": "Test Flexi Cap Direct Growth", "scheme_category": "Equity"}, nav

    monkeypatch.setattr(mf_data, "scheme_history", fake)


def test_analyze_endpoint(fake_history):
    r = client.get("/mf/123")
    assert r.status_code == 200
    body = r.json()
    assert body["risk"]["level"] in {"Low", "Medium", "High"}
    assert body["returns"]["5y"] is not None
    assert body["ai"]["source"] == "rules"  # no keys in tests
    assert "kharido" not in body["ai"]["text"].lower()
    assert body["disclaimer"]


def test_sip_endpoint_with_scheme(fake_history):
    r = client.post("/mf/sip", json={"monthly": 5000, "years": 10, "scheme_code": 123, "target": 2000000})
    body = r.json()
    assert r.status_code == 200 and body["basis"] == "historical_rolling"
    s = body["scenarios"]
    assert s["worst"]["value"] <= s["average"]["value"] <= s["best"]["value"]
    g = body["goal"]["monthly_needed"]
    assert g["worst"] >= g["average"] >= g["best"]


def test_sip_endpoint_assumed():
    r = client.post("/mf/sip", json={"monthly": 1000, "years": 5})
    assert r.status_code == 200 and r.json()["basis"] == "assumed"
    assert r.json()["invested"] == 60000


def test_summary_endpoint(fake_history):
    r = client.get("/mf/summary?codes=123,456,123")
    assert r.status_code == 200
    res = r.json()["results"]
    assert [x["scheme_code"] for x in res] == [123, 456]  # de-duplicated, order kept
    assert res[0]["risk"]["level"] in {"Low", "Medium", "High"}
    assert res[0]["returns"]["3y"] is not None


def test_summary_rejects_bad_codes():
    assert client.get("/mf/summary?codes=abc").status_code == 422
    too_many = ",".join(str(i) for i in range(40))
    assert client.get(f"/mf/summary?codes={too_many}").status_code == 422


def test_summary_survives_failed_scheme(monkeypatch):
    async def boom(code):
        raise RuntimeError("down")
    monkeypatch.setattr(mf_data, "scheme_history", boom)
    r = client.get("/mf/summary?codes=1")
    assert r.status_code == 200 and r.json()["results"][0]["risk"]["level"] == "Unknown"


def test_parse_amfi_new_layout_with_plan_option():
    text = """Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Plan;Option;Net Asset Value;Date

Open Ended Schemes(Children's Fund - Childrens' Fund)

Axis Mutual Fund

135762;INF846K01WO1;-;Axis Children's Fund;Direct Plan;Growth Option;31.9065;11-Dec-2026
"""
    r = mf_data.parse_amfi_navall(text)[0]
    assert r["nav"] == 31.9065 and r["nav_date"] == "11-Dec-2026"
    assert r["scheme_name"] == "Axis Children's Fund - Direct Plan - Growth Option"
    assert r["amc"] == "Axis Mutual Fund"


def test_active_schemes_drops_stale():
    rows = [
        {"scheme_code": 1, "scheme_name": "A", "nav_date": "11-Dec-2026", "category": None, "amc": None},
        {"scheme_code": 2, "scheme_name": "B", "nav_date": "02-Jul-2018", "category": None, "amc": None},
    ]
    assert [r["scheme_code"] for r in mf_data.active_schemes_from_amfi(rows)] == [1]


def test_rate_limit():
    from fastapi import FastAPI
    from app.ratelimit import RateLimitMiddleware
    a = FastAPI()
    a.add_middleware(RateLimitMiddleware, per_minute=3)

    @a.get("/x")
    def x():
        return {}

    c = TestClient(a)
    codes = [c.get("/x").status_code for _ in range(4)]
    assert codes == [200, 200, 200, 429]


def test_supabase_headers_for_both_key_types():
    from app.services.supabase_rest import server_headers
    assert server_headers("sb_secret_abc") == {"apikey": "sb_secret_abc"}
    h = server_headers("eyJhbGciOi.x.y")
    assert h["Authorization"] == "Bearer eyJhbGciOi.x.y"


def test_cors_allows_vercel_site():
    for origin, ok in (("https://nivesh-ai-ten.vercel.app", True),
                       ("https://nivesh-ai-git-main-devansh.vercel.app", True),
                       ("https://evil.example.com", False)):
        r = client.get("/health", headers={"Origin": origin})
        assert (r.headers.get("access-control-allow-origin") == origin) is ok
