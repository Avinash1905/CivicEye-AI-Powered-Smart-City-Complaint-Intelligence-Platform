"""Lightweight TTL cache with optional Redis backend and in-memory fallback."""

import time
from typing import Any, Optional


class TTLCache:
    """Simple in-memory TTL cache used when Redis is not connected."""

    def __init__(self) -> None:
        self._store: dict[str, tuple[Any, float]] = {}

    def set(self, key: str, value: Any, ttl_seconds: int = 60) -> None:
        self._store[key] = (value, time.monotonic() + ttl_seconds)

    def get(self, key: str) -> Optional[Any]:
        item = self._store.get(key)
        if not item:
            return None
        value, expires_at = item
        if time.monotonic() > expires_at:
            del self._store[key]
            return None
        return value

    def clear(self) -> None:
        self._store.clear()


app_cache = TTLCache()
