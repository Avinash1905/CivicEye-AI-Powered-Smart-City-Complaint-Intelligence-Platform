"""Historical analytics and predictive hotspot forecasting."""

from collections import Counter, defaultdict
from datetime import datetime, timezone
from typing import Any

from app.models.complaint import Complaint
from app.models.enums import ComplaintStatus


def compute_historical_analytics(complaints: list[Complaint]) -> dict[str, Any]:
    """Compute real historical metrics directly from persisted database records."""
    total = len(complaints)
    if total == 0:
        return {
            "total_complaints": 0,
            "new_complaints": 0,
            "active_complaints": 0,
            "resolved_complaints": 0,
            "critical_complaints": 0,
            "resolution_rate_percent": 0.0,
            "avg_resolution_hours": 0.0,
            "category_distribution": [],
            "monthly_trends": [],
            "status_distribution": [],
        }

    status_counts = Counter(c.status for c in complaints)
    cat_counts = Counter(c.category.name if c.category else "Uncategorized" for c in complaints)
    critical_count = sum(1 for c in complaints if c.priority == "critical")

    resolved_list = [c for c in complaints if c.status == ComplaintStatus.RESOLVED.value]
    resolution_hours: list[float] = []
    for c in resolved_list:
        if c.resolved_at and c.created_at:
            resolved_dt = c.resolved_at if c.resolved_at.tzinfo else c.resolved_at.replace(tzinfo=timezone.utc)
            created_dt = c.created_at if c.created_at.tzinfo else c.created_at.replace(tzinfo=timezone.utc)
            hours = max(0.1, (resolved_dt - created_dt).total_seconds() / 3600.0)
            resolution_hours.append(hours)

    avg_res_hours = round(sum(resolution_hours) / len(resolution_hours), 1) if resolution_hours else 0.0
    active_statuses = {
        ComplaintStatus.UNDER_REVIEW.value,
        ComplaintStatus.ASSIGNED.value,
        ComplaintStatus.IN_PROGRESS.value,
        ComplaintStatus.REOPENED.value,
    }
    active_count = sum(1 for c in complaints if c.status in active_statuses)

    monthly_map: dict[str, dict[str, int]] = defaultdict(lambda: {"submitted": 0, "resolved": 0})
    for c in complaints:
        month_key = c.created_at.strftime("%Y-%m") if c.created_at else datetime.now(timezone.utc).strftime("%Y-%m")
        monthly_map[month_key]["submitted"] += 1
        if c.status == ComplaintStatus.RESOLVED.value:
            monthly_map[month_key]["resolved"] += 1

    monthly_trends = [
        {"month": m, "submitted": vals["submitted"], "resolved": vals["resolved"]}
        for m, vals in sorted(monthly_map.items())
    ]

    return {
        "total_complaints": total,
        "new_complaints": status_counts.get(ComplaintStatus.SUBMITTED.value, 0),
        "active_complaints": active_count,
        "resolved_complaints": len(resolved_list),
        "critical_complaints": critical_count,
        "resolution_rate_percent": round((len(resolved_list) / total) * 100.0, 1),
        "avg_resolution_hours": avg_res_hours,
        "category_distribution": [
            {"category": name, "count": count} for name, count in cat_counts.most_common()
        ],
        "status_distribution": [
            {"status": status, "count": count} for status, count in status_counts.items()
        ],
        "monthly_trends": monthly_trends,
    }


def compute_predictive_insights(complaints: list[Complaint]) -> dict[str, Any]:
    """Forecast recurring hotspots and delayed-resolution risks from historical patterns.

    Clearly separates historical observations from model-estimated forecasts.
    """
    zone_groups: dict[str, list[Complaint]] = defaultdict(list)
    for c in complaints:
        zone = c.ward_or_zone or "Unassigned Zone"
        zone_groups[zone].append(c)

    hotspot_forecasts: list[dict[str, Any]] = []
    preventive_recommendations: list[dict[str, Any]] = []

    for zone, items in zone_groups.items():
        if not items:
            continue
        unresolved = [i for i in items if i.status != ComplaintStatus.RESOLVED.value]
        avg_sev = sum(i.severity_score for i in items) / len(items)
        risk_score = min(100.0, round((len(items) * 8.5) + (len(unresolved) * 7.0) + (avg_sev * 0.35), 1))
        top_cat = Counter(i.category.slug if i.category else "other" for i in items).most_common(1)[0][0]

        center_lat = sum(i.latitude for i in items) / len(items)
        center_lon = sum(i.longitude for i in items) / len(items)

        hotspot_forecasts.append(
            {
                "zone_name": zone,
                "predicted_top_issue": top_cat,
                "historical_count": len(items),
                "unresolved_count": len(unresolved),
                "forecast_risk_score": risk_score,
                "center_latitude": round(center_lat, 6),
                "center_longitude": round(center_lon, 6),
                "is_prediction": True,
            }
        )

        if risk_score >= 55.0:
            preventive_recommendations.append(
                {
                    "zone_name": zone,
                    "priority": "high" if risk_score >= 75.0 else "medium",
                    "issue_focus": top_cat,
                    "recommendation": (
                        f"Schedule proactive inspection for {top_cat.replace('_', ' ')} in {zone} "
                        f"({len(unresolved)} open reports, risk score {risk_score}/100)."
                    ),
                }
            )

    hotspot_forecasts.sort(key=lambda x: x["forecast_risk_score"], reverse=True)

    delayed_categories: dict[str, list[float]] = defaultdict(list)
    for c in complaints:
        if c.resolved_at and c.created_at:
            res = c.resolved_at if c.resolved_at.tzinfo else c.resolved_at.replace(tzinfo=timezone.utc)
            crt = c.created_at if c.created_at.tzinfo else c.created_at.replace(tzinfo=timezone.utc)
            hours = max(0.1, (res - crt).total_seconds() / 3600.0)
            cat_name = c.category.name if c.category else "Other"
            delayed_categories[cat_name].append(hours)

    delay_risks = [
        {
            "category": cat,
            "avg_resolution_hours": round(sum(hrs) / len(hrs), 1),
            "sample_size": len(hrs),
        }
        for cat, hrs in delayed_categories.items()
    ]
    delay_risks.sort(key=lambda x: x["avg_resolution_hours"], reverse=True)

    return {
        "methodology": "Weighted zone density + open backlog + severity heuristic (non-deep-learning forecast)",
        "hotspot_forecasts": hotspot_forecasts[:10],
        "delayed_resolution_risks": delay_risks[:6],
        "preventive_recommendations": preventive_recommendations[:6],
    }
