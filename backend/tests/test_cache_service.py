"""Unit tests for TTLCache service."""

import time
from app.services.cache import TTLCache


def test_ttl_cache_set_get_and_expire():
    cache = TTLCache()
    cache.set("stats", {"total": 10}, ttl_seconds=5)
    assert cache.get("stats") == {"total": 10}

    cache.set("short", "val", ttl_seconds=0)
    time.sleep(0.02)
    assert cache.get("short") is None
