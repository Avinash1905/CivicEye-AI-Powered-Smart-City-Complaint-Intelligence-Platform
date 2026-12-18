"""Tests for /api/v1/ai/duplicates endpoint."""


def test_ai_duplicates_endpoint(client):
    resp = client.post(
        "/api/v1/ai/duplicates",
        json={
            "title": "Deep pothole near Central Metro Exit 2",
            "description": "Large pothole near Central Metro",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "category_slug": "potholes",
        },
    )
    assert resp.status_code == 200
    assert resp.json()["auto_merged"] is False
    assert resp.json()["count"] >= 1
