"""NLP text classification, keyword extraction, and urgency analysis."""

import re
from typing import Any


CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "potholes": ["pothole", "crater", "hole in road", "road pit", "bumpy", "tire damage"],
    "garbage_accumulation": ["garbage", "trash", "waste", "dump", "litter", "stink", "bin overflow"],
    "water_leakage": ["water leak", "burst pipe", "pipeline", "tap", "water main", "leaking"],
    "drainage_sewage": ["drain", "sewage", "sewer", "manhole", "clogged", "gutter", "overflowing"],
    "broken_streetlights": ["streetlight", "street light", "lamp post", "dark street", "bulb", "flickering"],
    "waterlogging": ["waterlogging", "flood", "flooded", "submerged", "stagnant water", "knee deep"],
    "damaged_roads": ["damaged road", "broken road", "cracked asphalt", "pavement", "road collapse"],
    "damaged_infrastructure": ["bench", "railing", "bridge", "footpath", "signboard", "wall collapse"],
}

URGENCY_KEYWORDS = {
    "critical": ["electrocution", "live wire", "collapse", "sinkhole", "accident", "hospital", "school", "flooded", "sewage overflow"],
    "high": ["blocked", "burst", "deep", "dangerous", "urgent", "hazard", "no light", "children"],
    "medium": ["broken", "leaking", "overflow", "damaged", "smell", "cracked"],
}

LOCATION_PATTERN = re.compile(
    r"\b(?:near|at|opposite|behind|beside|on)\s+([A-Z][A-Za-z0-9\s\-]{2,40})",
    re.IGNORECASE,
)


def analyze_text(title: str, description: str) -> dict[str, Any]:
    """Classify civic complaint text and extract structured NLP signals."""
    combined = f"{title} {description}".lower()

    scores: dict[str, int] = {}
    matched_keywords: list[str] = []

    for category, keywords in CATEGORY_KEYWORDS.items():
        cat_score = 0
        for kw in keywords:
            if kw in combined:
                cat_score += 1
                matched_keywords.append(kw)
        if cat_score > 0:
            scores[category] = cat_score

    if scores:
        predicted_category = max(scores, key=lambda k: scores[k])
        confidence = min(0.95, 0.58 + 0.12 * scores[predicted_category])
    else:
        predicted_category = "other_safety"
        confidence = 0.45

    severity_indicators: list[str] = []
    urgency = "low"
    for level in ("critical", "high", "medium"):
        hits = [kw for kw in URGENCY_KEYWORDS[level] if kw in combined]
        if hits:
            severity_indicators.extend(hits)
            if urgency == "low":
                urgency = level

    location_refs = [m.strip(" .,;:") for m in LOCATION_PATTERN.findall(f"{title}. {description}")]

    return {
        "model_name": "civiceye-nlp-rule-classifier-v1",
        "is_fallback": True,
        "predicted_category": predicted_category,
        "confidence": round(confidence, 3),
        "keywords": sorted(set(matched_keywords)),
        "location_references": location_refs[:5],
        "severity_indicators": sorted(set(severity_indicators)),
        "urgency": urgency,
        "entities": {
            "locations": location_refs[:5],
            "hazards": sorted(set(severity_indicators)),
        },
    }
