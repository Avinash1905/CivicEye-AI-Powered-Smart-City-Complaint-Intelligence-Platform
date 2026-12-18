"""Unit tests for SLA overdue digest detection."""

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from app.workers.digest import find_sla_overdue_complaints


def test_find_sla_overdue_complaints():
    now = datetime.now(timezone.utc)
    cat = SimpleNamespace(sla_hours=24)
    overdue_comp = SimpleNamespace(
        tracking_code="CE-2026-9001",
        title="Unresolved leak",
        status="submitted",
        priority="high",
        created_at=now - timedelta(hours=30),
        category=cat,
    )
    resolved_comp = SimpleNamespace(
        tracking_code="CE-2026-9002",
        title="Resolved leak",
        status="resolved",
        priority="high",
        created_at=now - timedelta(hours=50),
        category=cat,
    )

    results = find_sla_overdue_complaints([overdue_comp, resolved_comp], now=now)
    assert len(results) == 1
    assert results[0]["tracking_code"] == "CE-2026-9001"
