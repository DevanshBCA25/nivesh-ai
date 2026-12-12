"""Mutual fund data: AMFI scheme list + NAV history from mfapi.in."""
from __future__ import annotations

import time

import httpx
import pandas as pd

from app.config import get_settings
from app.services import cache


def parse_amfi_navall(text: str) -> list[dict]:
    """Parse AMFI NAVAll.txt into rows.

    AMFI has used two layouts; columns are found from the header line so both work:
      old: Scheme Code;ISIN Growth;ISIN Reinvest;Scheme Name;Net Asset Value;Date
      new: Scheme Code;ISIN Growth;ISIN Reinvest;Scheme Name;Plan;Option;Net Asset Value;Date
    Non-data lines are category / AMC headings.
    """
    rows: list[dict] = []
    category, amc = None, None
    col = {"name": 3, "nav": 4, "date": 5, "plan": None, "option": None}
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("Scheme Code"):
            head = [h.strip().lower() for h in line.split(";")]
            find = lambda key: next((i for i, h in enumerate(head) if h.startswith(key)), None)  # noqa: E731
            col = {"name": find("scheme name"), "nav": find("net asset value"), "date": find("date"),
                   "plan": find("plan"), "option": find("option")}
            continue
        parts = [p.strip() for p in line.split(";")]
        if len(parts) > max(c for c in col.values() if c is not None) and parts[0].isdigit():
            try:
                nav = float(parts[col["nav"]])
            except (ValueError, TypeError):
                nav = None
            name = parts[col["name"]]
            extra = [parts[col[k]] for k in ("plan", "option") if col[k] is not None and parts[col[k]]]
            extra = [e for e in extra if e.lower() not in name.lower()]
            rows.append({
                "scheme_code": int(parts[0]),
                "isin_growth": parts[1] if parts[1] not in ("-", "") else None,
                "isin_reinvest": parts[2] if parts[2] not in ("-", "") else None,
                "scheme_name": " - ".join([name, *extra]),
                "nav": nav,
                "nav_date": parts[col["date"]],
                "category": category,
                "amc": amc,
            })
        elif "Schemes(" in line or line.startswith(("Open Ended", "Close Ended", "Interval")):
            category = line
        else:
            amc = line
    return rows


# The scheme list is large (10+ MB from mfapi), too big for the Redis free tier,
# so it is kept in process memory and refreshed once a day.
_schemes: list[dict] = []
_schemes_loaded_at: float = 0.0
SCHEME_LIST_TTL = 24 * 3600


def active_schemes_from_amfi(rows: list[dict], max_age_days: int = 30) -> list[dict]:
    """Schemes with a recent NAV only, so closed / merged funds do not show up in search."""
    from datetime import datetime, timedelta

    dates = []
    for r in rows:
        try:
            dates.append(datetime.strptime(r["nav_date"], "%d-%b-%Y"))
        except (ValueError, TypeError):
            dates.append(None)
    valid = [d for d in dates if d]
    if not valid:
        return []
    cutoff = max(valid) - timedelta(days=max_age_days)
    return [{"scheme_code": r["scheme_code"], "scheme_name": r["scheme_name"],
             "category": r["category"], "amc": r["amc"]}
            for r, d in zip(rows, dates) if d and d >= cutoff]


async def scheme_list() -> list[dict]:
    global _schemes, _schemes_loaded_at
    if _schemes and time.time() - _schemes_loaded_at < SCHEME_LIST_TTL:
        return _schemes
    s = get_settings()
    data: list[dict] = []
    async with httpx.AsyncClient(timeout=60, follow_redirects=True) as c:
        try:
            r = await c.get(s.amfi_nav_url)
            r.raise_for_status()
            data = active_schemes_from_amfi(parse_amfi_navall(r.text))
        except Exception:
            data = []
        if not data:  # fallback: mfapi full list (includes closed schemes)
            r = await c.get(f"{s.mfapi_base}/mf")
            r.raise_for_status()
            data = [{"scheme_code": int(x["schemeCode"]), "scheme_name": x["schemeName"]} for x in r.json()]
    _schemes, _schemes_loaded_at = data, time.time()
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
