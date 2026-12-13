"""Headers + error text for Supabase REST (PostgREST) calls with a server key.

Supabase has two kinds of server keys:
- legacy `service_role` key: a JWT (starts with "eyJ"), sent as apikey AND Authorization: Bearer
- new secret key `sb_secret_...`: not a JWT, must be sent ONLY in the apikey header
"""
from __future__ import annotations

import httpx


def server_headers(key: str) -> dict[str, str]:
    key = key.strip()
    h = {"apikey": key}
    if key.startswith("eyJ"):
        h["Authorization"] = f"Bearer {key}"
    return h


def check(r: httpx.Response) -> None:
    """raise_for_status with a hint, since 401/403 here almost always means the wrong key."""
    if r.status_code in (401, 403):
        raise RuntimeError(
            f"Supabase returned {r.status_code} ({r.text[:200]}). "
            "SUPABASE_SERVICE_ROLE_KEY must be the 'service_role' / 'secret' key (not anon / publishable), "
            "and schema.sql + grants.sql must have been run."
        )
    r.raise_for_status()
