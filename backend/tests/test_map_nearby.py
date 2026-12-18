"""API tests for /map/nearby geospatial discovery."""


def test_nearby_complaints_sorted_by_distance(client):
    resp = client.get("/api/v1/map/nearby?latitude=28.6139&longitude=77.2090&radius_meters=5000")
    assert resp.status_code == 200
    data = resp.json()
    assert data["count"] >= 1
    distances = [item["distance_meters"] for item in data["items"]]
    assert distances == sorted(distances)
