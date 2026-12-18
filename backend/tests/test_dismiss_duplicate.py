"""Tests for dismissing duplicate candidates."""

from tests.conftest import login_as


def test_dismiss_duplicate_candidate(client):
    citizen_token = login_as(client, "citizen@civiceye.demo")
    admin_token = login_as(client, "admin@civiceye.demo")

    client.post(
        "/api/v1/complaints",
        headers={"Authorization": f"Bearer {citizen_token}"},
        json={
            "title": "Deep pothole near Central Metro Exit 2",
            "description": "Pothole near Central Metro Exit 2 causing traffic.",
            "latitude": 28.6139,
            "longitude": 77.2090,
        },
    )
    dups = client.get("/api/v1/admin/duplicates", headers={"Authorization": f"Bearer {admin_token}"}).json()
    assert len(dups) >= 1

    dismiss = client.post(
        f"/api/v1/admin/duplicates/{dups[0]['id']}/dismiss",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert dismiss.status_code == 200
    assert dismiss.json()["status"] == "dismissed"
