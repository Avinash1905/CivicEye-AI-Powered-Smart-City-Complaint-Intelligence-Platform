"""Unit tests for CivicEye AI intelligence modules."""

from io import BytesIO
from PIL import Image

from app.ai.duplicates import find_duplicate_candidates, haversine_meters
from app.ai.nlp import analyze_text
from app.ai.severity import compute_severity_score
from app.ai.vision import analyze_image


def test_vision_fallback_and_image_quality():
    img = Image.new("RGB", (400, 300), color=(120, 140, 160))
    buf = BytesIO()
    img.save(buf, format="PNG")

    result = analyze_image(buf.getvalue(), filename="pothole_main_road.png", hint_text="deep pothole")
    assert result["is_fallback"] is True
    assert result["predicted_category"] == "potholes"
    assert result["image_quality"]["width"] == 400
    assert result["image_quality"]["height"] == 300
    assert len(result["detected_objects"]) == 1


def test_nlp_classification_and_urgency():
    res = analyze_text(
        "Flooded street near Central Hospital",
        "Knee deep waterlogging and sewage overflow near Central Hospital gate, urgent hazard.",
    )
    assert res["predicted_category"] in {"waterlogging", "drainage_sewage"}
    assert res["urgency"] == "critical"
    assert len(res["keywords"]) >= 1
    assert len(res["severity_indicators"]) >= 1


def test_haversine_and_duplicate_ranking():
    dist = haversine_meters(28.6139, 77.2090, 28.6145, 77.2095)
    assert 50 < dist < 120

    existing = [
        {
            "id": "11111111-1111-1111-1111-111111111111",
            "tracking_code": "CE-2026-0001",
            "title": "Deep pothole near Central Metro",
            "description": "Large pothole on outer circle road",
            "status": "submitted",
            "latitude": 28.6140,
            "longitude": 77.2091,
            "category_slug": "potholes",
        }
    ]
    matches = find_duplicate_candidates(
        target_text="Deep pothole near Central Metro road",
        target_lat=28.6139,
        target_lon=77.2090,
        target_category_slug="potholes",
        existing_complaints=existing,
    )
    assert len(matches) == 1
    assert matches[0]["similarity_score"] >= 0.5


def test_explainable_severity_scoring():
    sev = compute_severity_score(
        category_slug="waterlogging",
        urgency="critical",
        nearby_similar_count=2,
        safety_keywords_count=2,
        has_media=True,
    )
    assert sev["priority"] == "critical"
    assert sev["severity_score"] >= 82.0
    assert "category_base_weight" in sev["explanation"]
