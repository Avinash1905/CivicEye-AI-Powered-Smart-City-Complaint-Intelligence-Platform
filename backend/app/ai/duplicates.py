"""Semantic and geospatial duplicate complaint detection."""

import math
from typing import Any

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance between two WGS84 coordinates in meters."""
    r = 6371000.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)

    a = math.sin(d_phi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return r * c


def find_duplicate_candidates(
    *,
    target_text: str,
    target_lat: float,
    target_lon: float,
    target_category_slug: str,
    existing_complaints: list[dict[str, Any]],
    max_distance_meters: float = 500.0,
    min_similarity: float = 0.35,
) -> list[dict[str, Any]]:
    """Compare a complaint against nearby existing complaints using TF-IDF + spatial proximity.

    Never auto-merges complaints; returns ranked candidates for human/admin review.
    """
    nearby: list[tuple[dict[str, Any], float]] = []
    for item in existing_complaints:
        dist = haversine_meters(target_lat, target_lon, item["latitude"], item["longitude"])
        if dist <= max_distance_meters:
            nearby.append((item, dist))

    if not nearby:
        return []

    corpus = [target_text] + [f"{c['title']} {c['description']}" for c, _ in nearby]
    vectorizer = TfidfVectorizer(stop_words="english")
    try:
        tfidf_matrix = vectorizer.fit_transform(corpus)
        sims = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()
    except ValueError:
        sims = [0.0] * len(nearby)

    candidates: list[dict[str, Any]] = []
    for idx, (comp, dist) in enumerate(nearby):
        text_sim = float(sims[idx])
        spatial_score = max(0.0, 1.0 - (dist / max_distance_meters))
        category_bonus = 0.15 if comp.get("category_slug") == target_category_slug else 0.0
        combined_score = min(1.0, (0.55 * text_sim) + (0.30 * spatial_score) + category_bonus)

        if combined_score >= min_similarity:
            candidates.append(
                {
                    "candidate_complaint_id": comp["id"],
                    "tracking_code": comp.get("tracking_code"),
                    "title": comp["title"],
                    "status": comp.get("status"),
                    "distance_meters": round(dist, 1),
                    "text_similarity": round(text_sim, 3),
                    "similarity_score": round(combined_score, 3),
                }
            )

    candidates.sort(key=lambda x: x["similarity_score"], reverse=True)
    return candidates[:10]
