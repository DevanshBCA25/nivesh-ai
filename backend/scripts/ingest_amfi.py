"""Daily job: download AMFI NAVAll.txt and upsert schemes + today's NAV into Supabase.

Usage: python -m scripts.ingest_amfi   (from backend/, needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
       python -m scripts.ingest_amfi --dry-run   (just parse and print counts)
"""
from __future__ import annotations

import sys
from datetime import datetime

import httpx

from app.config import get_settings
from app.services.mf_data import parse_amfi_navall
from app.services.supabase_rest import check, server_headers

BATCH = 1000


def upsert(client: httpx.Client, base: str, table: str, rows: list[dict], conflict: str) -> None:
    for i in range(0, len(rows), BATCH):
        r = client.post(
            f"{base}/rest/v1/{table}?on_conflict={conflict}",
            json=rows[i:i + BATCH],
            headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
        )
        check(r)


def main(dry_run: bool) -> None:
    s = get_settings()
    resp = httpx.get(s.amfi_nav_url, timeout=60, follow_redirects=True)
    resp.raise_for_status()
    text = resp.text
    rows = parse_amfi_navall(text)
    schemes = [{k: r[k] for k in ("scheme_code", "scheme_name", "amc", "category", "isin_growth", "isin_reinvest")}
               for r in rows]
    navs = []
    for r in rows:
        if r["nav"] is None:
            continue
        try:
            d = datetime.strptime(r["nav_date"], "%d-%b-%Y").date().isoformat()
        except ValueError:
            continue
        navs.append({"scheme_code": r["scheme_code"], "nav_date": d, "nav": r["nav"]})
    print(f"parsed {len(schemes)} schemes, {len(navs)} NAV rows")
    if dry_run:
        return
    if not (s.supabase_url and s.supabase_service_role_key):
        sys.exit("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set")
    headers = server_headers(s.supabase_service_role_key)
    with httpx.Client(timeout=60, headers=headers) as c:
        upsert(c, s.supabase_url, "mf_schemes", schemes, "scheme_code")
        upsert(c, s.supabase_url, "mf_nav", navs, "scheme_code,nav_date")
    print("done")


if __name__ == "__main__":
    main("--dry-run" in sys.argv)
