"""Market overview numbers from our own end-of-day data: index moves, top movers, breadth."""
from __future__ import annotations

HEADLINE = ["Nifty 50", "Nifty Next 50", "Nifty Bank", "NIFTY Midcap 100", "NIFTY Smallcap 100", "India VIX"]
SECTORS = ["Nifty IT", "Nifty Bank", "Nifty Private Bank", "Nifty PSU Bank", "Nifty Financial Services", "Nifty Auto",
           "Nifty Pharma", "Nifty Healthcare Index", "Nifty FMCG", "Nifty Metal", "Nifty Energy", "Nifty Oil & Gas",
           "Nifty Realty", "Nifty Media", "Nifty Consumer Durables", "Nifty Infrastructure", "Nifty India Defence",
           "Nifty Capital Markets", "Nifty Power", "Nifty Chemicals"]
MIN_TURNOVER = 5e7  # ₹5 crore traded in the day: keeps tiny, illiquid stocks out of the mover lists


def is_fund_like(symbol: str, name: str | None) -> bool:
    """ETFs and liquid funds trade like stocks on NSE but are not companies; keep them out of mover lists."""
    text = f"{symbol} {name or ''}".upper()
    return any(k in text for k in ("ETF", "BEES", "LIQUID", "INVIT", " REIT"))


def day_change(close: float | None, prev: float | None) -> tuple[float | None, float | None]:
    """(change in points/₹, change as a fraction) vs the previous close."""
    if close is None or not prev:
        return None, None
    return close - prev, close / prev - 1


def index_moves(rows: list[dict], names: list[str]) -> list[dict]:
    """rows: index_eod rows for the last two dates -> [{name, close, change, change_pct, date}] in `names` order."""
    by: dict[str, dict[str, float]] = {}
    for r in rows:
        by.setdefault(r["index_name"], {})[r["trade_date"]] = r["close"]
    out = []
    for n in names:
        d = by.get(n)
        if not d:
            continue
        dates = sorted(d)
        close = d[dates[-1]]
        prev = d[dates[-2]] if len(dates) > 1 else None
        ch, pct = day_change(close, prev)
        out.append({"name": n, "close": close, "change": ch, "change_pct": pct, "date": dates[-1]})
    return out


def quote_rows(day: list[dict]) -> list[dict]:
    out = []
    for r in day:
        ch, pct = day_change(r.get("close"), r.get("prev_close"))
        out.append({"symbol": r["symbol"], "name": r.get("name"), "series": r.get("series"),
                    "close": r.get("close"), "prev_close": r.get("prev_close"), "change": ch, "change_pct": pct,
                    "high": r.get("high"), "low": r.get("low"), "volume": r.get("volume"),
                    "turnover": r.get("turnover"), "date": r.get("trade_date")})
    return out


def movers(quotes: list[dict], n: int = 10) -> dict:
    eq = [q for q in quotes if q["series"] == "EQ" and q["change_pct"] is not None
          and not is_fund_like(q["symbol"], q.get("name"))]
    liquid = [q for q in eq if (q["turnover"] or 0) >= MIN_TURNOVER]
    up = sum(q["change_pct"] > 0 for q in eq)
    down = sum(q["change_pct"] < 0 for q in eq)
    return {
        "gainers": sorted(liquid, key=lambda q: q["change_pct"], reverse=True)[:n],
        "losers": sorted(liquid, key=lambda q: q["change_pct"])[:n],
        "most_active": sorted(eq, key=lambda q: q["turnover"] or 0, reverse=True)[:n],
        "breadth": {"advances": up, "declines": down, "unchanged": len(eq) - up - down},
    }
