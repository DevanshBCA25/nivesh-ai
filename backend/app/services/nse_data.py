"""NSE end-of-day files: CM bhavcopy (UDiFF format) and daily index closes.

Files (public, published every trading day evening):
  https://nsearchives.nseindia.com/content/cm/BhavCopy_NSE_CM_0_0_0_{YYYYMMDD}_F_0000.csv.zip
  https://nsearchives.nseindia.com/content/indices/ind_close_all_{DDMMYYYY}.csv
NSE wants browser-like headers and a session cookie from the main site.
"""
from __future__ import annotations

import csv
import io
import zipfile
from datetime import date, datetime

import httpx

BHAV_URL = "https://nsearchives.nseindia.com/content/cm/BhavCopy_NSE_CM_0_0_0_{d:%Y%m%d}_F_0000.csv.zip"
INDEX_URL = "https://nsearchives.nseindia.com/content/indices/ind_close_all_{d:%d%m%Y}.csv"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "Referer": "https://www.nseindia.com/",
}
# Equity series we keep (EQ = normal, BE/BZ = trade-for-trade). Skips bonds, ETFs' odd series etc.
KEEP_SERIES = {"EQ", "BE", "BZ", "SM", "ST"}


def _norm(row: dict) -> dict:
    return {(k or "").strip().lower(): (v or "").strip() for k, v in row.items()}


def _num(x: str) -> float | None:
    try:
        return float(x.replace(",", ""))
    except (ValueError, AttributeError):
        return None


def _parse_date(x: str) -> str | None:
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d-%b-%Y", "%d/%m/%Y"):
        try:
            return datetime.strptime(x.strip(), fmt).date().isoformat()
        except ValueError:
            continue
    return None


def parse_bhavcopy(text: str) -> list[dict]:
    """Parse UDiFF CM bhavcopy CSV text into stock_eod rows."""
    out = []
    for raw in csv.DictReader(io.StringIO(text)):
        r = _norm(raw)
        if r.get("fininstrmtp", "STK") not in ("STK", ""):
            continue
        series = r.get("sctysrs", "")
        if series not in KEEP_SERIES:
            continue
        close = _num(r.get("clspric", ""))
        d = _parse_date(r.get("traddt", ""))
        if close is None or d is None:
            continue
        vol = _num(r.get("ttltradgvol", ""))
        out.append({
            "symbol": r.get("tckrsymb", ""),
            "series": series,
            "trade_date": d,
            "open": _num(r.get("opnpric", "")),
            "high": _num(r.get("hghpric", "")),
            "low": _num(r.get("lwpric", "")),
            "close": close,
            "prev_close": _num(r.get("prvsclsgpric", "")),
            "volume": int(vol) if vol is not None else None,
            "turnover": _num(r.get("ttltrfval", "")),
            "isin": r.get("isin") or None,
            "name": r.get("fininstrmnm") or None,
        })
    return out


def parse_index_close(text: str) -> list[dict]:
    """Parse ind_close_all CSV into index_eod rows."""
    out = []
    for raw in csv.DictReader(io.StringIO(text)):
        r = _norm(raw)
        name = r.get("index name")
        d = _parse_date(r.get("index date", ""))
        close = _num(r.get("closing index value", ""))
        if name and d and close is not None:
            out.append({"index_name": name, "trade_date": d, "close": close})
    return out


def unzip_first_csv(blob: bytes) -> str:
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        name = next(n for n in z.namelist() if n.lower().endswith(".csv"))
        return z.read(name).decode("utf-8", errors="replace")


def nse_client() -> httpx.Client:
    c = httpx.Client(headers=HEADERS, timeout=60, follow_redirects=True)
    try:
        c.get("https://www.nseindia.com/")  # sets cookies
    except httpx.HTTPError:
        pass
    return c


def fetch_day(client: httpx.Client, d: date) -> tuple[list[dict], list[dict]] | None:
    """Returns (stock rows, index rows) or None on holidays / missing files."""
    r = client.get(BHAV_URL.format(d=d))
    if r.status_code == 404 or not r.content.startswith(b"PK"):
        return None
    r.raise_for_status()
    stocks = parse_bhavcopy(unzip_first_csv(r.content))
    idx: list[dict] = []
    ri = client.get(INDEX_URL.format(d=d))
    if ri.status_code == 200:
        idx = parse_index_close(ri.text)
    return stocks, idx
