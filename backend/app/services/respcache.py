"""In-process cache for whole API responses. Market data changes once a day, so a short TTL
makes repeat visits instant without serving stale numbers for long."""
from __future__ import annotations

import functools
import time
from collections import OrderedDict
from typing import Any, Awaitable, Callable

_store: OrderedDict[str, tuple[float, Any]] = OrderedDict()
MAX_ENTRIES = 500


def clear() -> None:
    _store.clear()


def cached(ttl_seconds: int = 1800) -> Callable:
    def deco(fn: Callable[..., Awaitable[Any]]) -> Callable[..., Awaitable[Any]]:
        @functools.wraps(fn)
        async def wrapper(*args: Any, **kwargs: Any) -> Any:
            key = f"{fn.__module__}.{fn.__name__}:{args!r}:{sorted(kwargs.items())!r}"
            hit = _store.get(key)
            now = time.monotonic()
            if hit and hit[0] > now:
                _store.move_to_end(key)
                return hit[1]
            value = await fn(*args, **kwargs)  # errors (HTTPException) are not cached
            _store[key] = (now + ttl_seconds, value)
            _store.move_to_end(key)
            while len(_store) > MAX_ENTRIES:
                _store.popitem(last=False)
            return value
        return wrapper
    return deco
