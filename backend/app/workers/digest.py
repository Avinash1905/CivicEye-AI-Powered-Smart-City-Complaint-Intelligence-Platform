"""Background worker helper to detect SLA-overdue complaints."""

from datetime import datetime, timezone
from typing import Any

from app.models.complaint import Complaint
from app.models.enums import ComplaintStatus


def find_sla_overdue_complaints(complaints: list[Complaint], now: datetime | None = None) -> list[dict[str, Any]]:
    """Identify open complaints that have exceeded their category SLA hours."""
    ref_now = now or datetime.now(timezone.utc)
    overdue: list[dict[str, Any]] = []
    closed_statuses = {ComplaintStatus.RESOLVED.value, ComplaintStatus.REJECTED.value}

    for comp in complaints:
        if comp.status in closed_statuses or not comp.created_at or not comp.category:
            continue
        created = comp.created_at if comp.created_at.tzinfo else comp.created_at.replace(tzinfo=timezone.utc)
        elapsed_hours = (ref_now - created).total_seconds() / 3600.0
        if elapsed_hours > comp.category.sla_hours:
            overdue.append(
                {
                    "tracking_code": comp.tracking_code,
                    "title": comp.title,
                    "sla_hours": comp.category.sla_hours,
                    "elapsed_hours": round(elapsed_hours, 1),
                    "priority": comp.priority,
                }
            )
    return overdue
