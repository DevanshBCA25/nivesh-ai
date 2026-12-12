"""Tiny cache: Upstash Redis (REST) when configured, else in-process dict."""
from __future__ import annotations

import json
import time
from typing import Any

import httpx

from app.config import get_settings

_mem: dict[str, tuple[float, str]] = {}


async def get(key: str) -> Any | None:
    s = get_settings()
    if s.upstash_redis_rest_url:
        try:
            async with httpx.AsyncClient(timeout=5) as c:
                r = await c.get(
                    f"{s.upstash_redis_rest_url}/get/{key}",
                    headers={"Authorization": f"Bearer {s.upstash_redis_rest_token}"},
                )
                val = r.json().get("result")
                return json.loads(val) if val else None
        except Exception:
            return None
    hit = _mem.get(key)
    if hit and hit[0] > time.time():
        return json.loads(hit[1])
    return None


async def set(key: str, value: Any, ttl_seconds: int = 6 * 3600) -> None:
    s = get_settings()
    payload = json.dumps(value)
    if s.upstash_redis_rest_url:
        try:
            async with httpx.AsyncClient(timeout=5) as c:
                await c.post(
                    f"{s.upstash_redis_rest_url}/set/{key}?EX={ttl_seconds}",
                    headers={"Authorization": f"Bearer {s.upstash_redis_rest_token}"},
                    content=payload,
                )
        except Exception:
            pass
        return
    if len(_mem) > 2000:
        _mem.clear()
    _mem[key] = (time.time() + ttl_seconds, payload)
