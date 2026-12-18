"""Pagination metadata helper for list endpoints."""

from typing import Any


def build_pagination_meta(total: int, skip: int, limit: int) -> dict[str, Any]:
    """Compute standardized pagination metadata."""
    page = (skip // limit) + 1 if limit > 0 else 1
    total_pages = max(1, (total + limit - 1) // limit) if limit > 0 else 1
    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "page": page,
        "total_pages": total_pages,
        "has_next": (skip + limit) < total,
        "has_prev": skip > 0,
    }
