"""Unit tests for pagination metadata helper."""

from app.utils.pagination import build_pagination_meta


def test_build_pagination_meta():
    meta = build_pagination_meta(total=45, skip=20, limit=20)
    assert meta["page"] == 2
    assert meta["total_pages"] == 3
    assert meta["has_next"] is True
    assert meta["has_prev"] is True
