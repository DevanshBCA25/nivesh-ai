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


BONDS = ["Nifty 10 yr Benchmark G-Sec", "Nifty 4-8 yr G-Sec Index", "Nifty 8-13 yr G-Sec", "Nifty 11-15 yr G-Sec Index",
         "Nifty 15 yr and above G-Sec Index", "Nifty Composite G-sec Index", "Nifty 1D Rate Index"]
BROAD = ["Nifty 50", "Nifty Next 50", "Nifty 100", "Nifty 200", "Nifty 500", "NIFTY Midcap 100", "Nifty Midcap 150",
         "NIFTY Smallcap 100", "Nifty Smallcap 250", "Nifty Microcap 250", "Nifty Total Market", "India VIX"]
PERIODS = {"1w": 7, "1m": 30, "3m": 91, "1y": 365, "3y": 1095, "5y": 1826}


def period_dates(all_dates: list[str]) -> dict[str, str]:
    """For each period, the last trading date on or before (latest - period). Needs sorted ISO dates."""
    from datetime import date, timedelta
    if not all_dates:
        return {}
    last = date.fromisoformat(all_dates[-1])
    out = {"now": all_dates[-1]}
    if len(all_dates) > 1:
        out["1d"] = all_dates[-2]
    for k, days in PERIODS.items():
        target = (last - timedelta(days=days)).isoformat()
        older = [d for d in all_dates if d <= target]
        if older and (date.fromisoformat(target) - date.fromisoformat(older[-1])).days <= 10:
            out[k] = older[-1]
    return out


def index_table(rows: list[dict], dates: dict[str, str], names: list[str] | None = None) -> list[dict]:
    """[{name, close, returns: {1d, 1w, 1m, 3m, 1y, 3y, 5y}}]. 3y/5y are yearly (CAGR); shorter ones are plain."""
    by: dict[str, dict[str, float]] = {}
    for r in rows:
        by.setdefault(r["index_name"], {})[r["trade_date"]] = r["close"]
    order = names if names is not None else sorted(by)
    out = []
    for n in order:
        d = by.get(n)
        if not d or dates.get("now") not in d:
            continue
        close = d[dates["now"]]
        rets = {}
        for k in ["1d", *PERIODS]:
            base = d.get(dates.get(k, ""))
            if not base:
                rets[k] = None
                continue
            r = close / base - 1
            if k in ("3y", "5y"):
                r = (close / base) ** (1 / int(k[0])) - 1
            rets[k] = r
        out.append({"name": n, "close": close, "returns": rets})
    return out


def etf_kind(symbol: str, name: str | None) -> str:
    t = f"{symbol} {name or ''}".upper()
    if "GOLD" in t:
        return "Gold"
    if "SILVER" in t:
        return "Silver"
    if "LIQUID" in t or "MONEY" in t or "OVERNIGHT" in t:
        return "Liquid / money market"
    if any(k in t for k in ("GILT", "GSEC", "G-SEC", "BOND", "SDL", "BHARAT BOND", "BBETF")):
        return "Bonds"
    if any(k in t for k in ("NASDAQ", "S&P", "HANG", "MAFANG", "US ", "GLOBAL", "INTL", "NYSE", "FANG")):
        return "International"
    return "Equity index"


CURRENCIES = {"USD": "US dollar", "EUR": "Euro", "GBP": "British pound", "JPY": "Japanese yen",
              "SGD": "Singapore dollar", "AUD": "Australian dollar", "CAD": "Canadian dollar",
              "CHF": "Swiss franc", "CNY": "Chinese yuan", "HKD": "Hong Kong dollar", "NZD": "New Zealand dollar",
              "THB": "Thai baht", "MYR": "Malaysian ringgit", "KRW": "South Korean won", "ZAR": "South African rand"}


def fx_table(series: dict[str, dict[str, float]]) -> tuple[str | None, list[dict], list[dict]]:
    """Frankfurter time series with base=INR ({date: {CUR: units per 1 INR}}) ->
    (latest date, [{code, name, inr, change_1d, change_1m, change_1y}], weekly USD/INR chart)."""
    from datetime import date, timedelta
    dates = sorted(series)
    if not dates:
        return None, [], []
    last = dates[-1]

    def on_or_before(days: int) -> str | None:
        target = (date.fromisoformat(last) - timedelta(days=days)).isoformat()
        older = [d for d in dates if d <= target]
        return older[-1] if older else None

    refs = {"change_1d": dates[-2] if len(dates) > 1 else None, "change_1m": on_or_before(30),
            "change_1y": on_or_before(365)}
    rows = []
    for code, name in CURRENCIES.items():
        per_inr = series[last].get(code)
        if not per_inr:
            continue
        inr = 1 / per_inr
        row = {"code": code, "name": name, "inr": inr}
        for k, d in refs.items():
            old = series.get(d or "", {}).get(code)
            row[k] = (inr / (1 / old) - 1) if old else None
        rows.append(row)
    chart, seen_week = [], set()
    for d in dates:
        wk = date.fromisoformat(d).isocalendar()[:2]
        v = series[d].get("USD")
        if v and wk not in seen_week:
            seen_week.add(wk)
            chart.append({"d": d, "v": round(1 / v, 3)})
    return last, rows, chart


def eur_to_inr_base(series: dict[str, dict[str, float]]) -> dict[str, dict[str, float]]:
    """{date: {CUR: per EUR}} incl. INR -> {date: {CUR: per INR}} incl. EUR."""
    out = {}
    for d, rates in series.items():
        inr = rates.get("INR")
        if not inr:
            continue
        row = {k: v / inr for k, v in rates.items() if k != "INR" and v}
        row["EUR"] = 1 / inr
        out[d] = row
    return out
