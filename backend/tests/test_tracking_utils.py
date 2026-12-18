"""Unit tests for tracking code validation."""

from app.utils.tracking import is_valid_tracking_code


def test_valid_and_invalid_tracking_codes():
    assert is_valid_tracking_code("CE-2026-1001") is True
    assert is_valid_tracking_code("CE-2026-99999") is True
    assert is_valid_tracking_code("INVALID-123") is False
    assert is_valid_tracking_code("CE-26-10") is False
