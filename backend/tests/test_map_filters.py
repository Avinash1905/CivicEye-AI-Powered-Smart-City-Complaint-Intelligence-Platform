"""Tests for /map/complaints filtering parameters."""


def test_map_complaints_filters(client):
    resp = client.get("/api/v1/map/complaints?priority=critical")
    assert resp.status_code == 200
    features = resp.json()["features"]
    assert all(f["properties"]["priority"] == "critical" for f in features)
