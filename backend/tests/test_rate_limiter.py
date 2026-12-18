"""Unit tests for sliding-window rate limiter."""

from types import SimpleNamespace
import pytest
from fastapi import HTTPException

from app.core.dependencies import _rate_limit_buckets, check_rate_limit


def test_rate_limiter_enforces_threshold(monkeypatch):
    _rate_limit_buckets.clear()
    monkeypatch.setattr("app.core.dependencies.get_settings", lambda: SimpleNamespace(rate_limit_per_minute=2))
    req = SimpleNamespace(client=SimpleNamespace(host="10.0.0.99"))

    check_rate_limit(req)
    check_rate_limit(req)
    with pytest.raises(HTTPException) as exc:
        check_rate_limit(req)
    assert exc.value.status_code == 429
