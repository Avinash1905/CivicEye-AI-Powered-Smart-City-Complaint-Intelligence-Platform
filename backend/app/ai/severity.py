"""Explainable severity scoring model for civic complaints."""

from typing import Any

from app.models.enums import PriorityLevel

CATEGORY_BASE_WEIGHTS: dict[str, float] = {
    "waterlogging": 72.0,
    "drainage_sewage": 68.0,
    "water_leakage": 62.0,
    "potholes": 58.0,
    "damaged_roads": 56.0,
    "broken_streetlights": 52.0,
    "damaged_infrastructure": 50.0,
    "garbage_accumulation": 46.0,
    "other_safety": 45.0,
}

URGENCY_BONUS: dict[str, float] = {
    "critical": 22.0,
    "high": 14.0,
    "medium": 6.0,
    "low": 0.0,
}


def compute_severity_score(
    *,
    category_slug: str,
    urgency: str,
    nearby_similar_count: int = 0,
    safety_keywords_count: int = 0,
    has_media: bool = False,
) -> dict[str, Any]:
    """Compute an explainable severity score (0-100) and priority tier."""
    base = CATEGORY_BASE_WEIGHTS.get(category_slug, 45.0)
    urgency_pts = URGENCY_BONUS.get(urgency, 0.0)
    cluster_pts = min(15.0, nearby_similar_count * 4.5)
    keyword_pts = min(10.0, safety_keywords_count * 3.0)
    media_pts = 3.0 if has_media else 0.0

    total = min(100.0, round(base + urgency_pts + cluster_pts + keyword_pts + media_pts, 1))

    if total >= 82.0:
        priority = PriorityLevel.CRITICAL.value
    elif total >= 65.0:
        priority = PriorityLevel.HIGH.value
    elif total >= 45.0:
        priority = PriorityLevel.MEDIUM.value
    else:
        priority = PriorityLevel.LOW.value

    return {
        "severity_score": total,
        "priority": priority,
        "explanation": {
            "category_base_weight": base,
            "urgency_bonus": urgency_pts,
            "nearby_cluster_impact": cluster_pts,
            "safety_keyword_impact": keyword_pts,
            "media_verification_bonus": media_pts,
        },
    }
