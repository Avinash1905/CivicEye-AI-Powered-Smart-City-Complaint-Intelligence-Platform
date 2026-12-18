"""Tests for complaint creation, media upload, AI classification, duplicate detection, and map GeoJSON."""

from io import BytesIO
from PIL import Image

from tests.conftest import login_as


def test_ai_classify_and_duplicate_detection(client):
    resp = client.post(
        "/api/v1/ai/classify",
        json={
            "title": "Deep pothole near Central Metro Exit 2",
            "description": "Large pothole on the main road causing traffic hazard near Central Metro.",
            "latitude": 28.6139,
            "longitude": 77.2090,
        },
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["nlp"]["predicted_category"] == "potholes"
    assert body["severity"]["severity_score"] >= 50
    assert len(body["potential_duplicates"]) >= 1


def test_create_complaint_and_upload_image(client):
    token = login_as(client, "citizen@civiceye.demo")
    create = client.post(
        "/api/v1/complaints",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "title": "Broken streetlight near West Park gate",
            "description": "Streetlight pole #14 has been flickering and completely dark at night.",
            "latitude": 28.6100,
            "longitude": 77.2050,
            "landmark": "West Park North Gate",
            "ward_or_zone": "West End",
        },
    )
    assert create.status_code == 201, create.text
    comp = create.json()
    assert comp["tracking_code"].startswith("CE-")
    assert comp["status"] == "submitted"

    # Upload a valid PNG image
    img = Image.new("RGB", (320, 240), color=(40, 80, 160))
    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    up = client.post(
        f"/api/v1/complaints/{comp['id']}/media",
        headers={"Authorization": f"Bearer {token}"},
        data={"media_type": "image"},
        files={"file": ("streetlight.png", buf, "image/png")},
    )
    assert up.status_code == 201, up.text
    assert up.json()["file_name"] == "streetlight.png"


def test_map_geojson_and_public_stats(client):
    geojson = client.get("/api/v1/map/complaints")
    assert geojson.status_code == 200
    data = geojson.json()
    assert data["type"] == "FeatureCollection"
    assert len(data["features"]) >= 6

    stats = client.get("/api/v1/analytics/public-stats")
    assert stats.status_code == 200
    assert stats.json()["total_complaints"] >= 6
