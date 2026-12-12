"""Mutual fund data: AMFI scheme list + NAV history from mfapi.in."""
from __future__ import annotations

import pandas as pd
import httpx

from app.config import get_settings
from app.services import cache


def parse_amfi_navall(text: str) -> list[dict]:
    """Parse AMFI NAVAll.txt into rows. Format:
    Scheme Code;ISIN Div Payout/ISIN Growth;ISIN Div Reinvestment;Scheme Name;Net Asset Value;Date
    Non-data lines are category / AMC headings."""
    rows: list[dict] = []
    category, amc = None, None
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("Scheme Code"):
            continue
        parts = line.split(";")
        if len(parts) >= 6 and parts[0].isdigit():
            try:
                nav = float(parts[4])
            except ValueError:
                nav = None
            rows.append({
                "scheme_code": int(parts[0]),
                "isin_growth": parts[1] if parts[1] not in ("-", "") else None,
                "isin_reinvest": parts[2] if parts[2] not in ("-", "") else None,
                "scheme_name": parts[3].strip(),
                "nav": nav,
                "nav_date": parts[5].strip(),
                "category": category,
                "amc": amc,
            })
        elif "Schemes(" in line or line.startswith(("Open Ended", "Close Ended", "Interval")):
            category = line
        else:
            amc = line
    return rows


async def scheme_list() -> list[dict]:
    cached = await cache.get("mf:schemes")
    if cached:
        return cached
    s = get_settings()
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.get(f"{s.mfapi_base}/mf")
        r.raise_for_status()
        data = [{"scheme_code": int(x["schemeCode"]), "scheme_name": x["schemeName"]} for x in r.json()]
    await cache.set("mf:schemes", data, ttl_seconds=24 * 3600)
    return data


async def search_schemes(q: str, limit: int = 20) -> list[dict]:
    words = [w for w in q.lower().split() if w]
    if not words:
        return []
    out = []
    for s in await scheme_list():
        name = s["scheme_name"].lower()
        if all(w in name for w in words):
            out.append(s)
    # Prefer Direct Growth plans, then shorter names
    out.sort(key=lambda s: (
        "direct" not in s["scheme_name"].lower(),
        "growth" not in s["scheme_name"].lower(),
        len(s["scheme_name"]),
    ))
    return out[:limit]


async def scheme_history(code: int) -> tuple[dict, pd.Series]:
    key = f"mf:hist:{code}"
    payload = await cache.get(key)
    if not payload:
        s = get_settings()
        async with httpx.AsyncClient(timeout=30) as c:
            r = await c.get(f"{s.mfapi_base}/mf/{code}")
            r.raise_for_status()
            payload = r.json()
        await cache.set(key, payload, ttl_seconds=6 * 3600)
    return payload.get("meta", {}), history_to_series(payload.get("data", []))


def history_to_series(data: list[dict]) -> pd.Series:
    if not data:
        return pd.Series(dtype=float)
    df = pd.DataFrame(data)
    df["date"] = pd.to_datetime(df["date"], format="%d-%m-%Y", errors="coerce")
    df["nav"] = pd.to_numeric(df["nav"], errors="coerce")
    df = df.dropna().drop_duplicates("date").sort_values("date")
    return pd.Series(df["nav"].to_numpy(), index=pd.DatetimeIndex(df["date"]), name="nav")
