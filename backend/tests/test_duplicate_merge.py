"""API tests for duplicate candidate detection and admin merge approval."""

from tests.conftest import login_as


def test_duplicate_candidate_and_admin_merge(client):
    citizen_token = login_as(client, "citizen@civiceye.demo")
    admin_token = login_as(client, "admin@civiceye.demo")

    # Submit a complaint very close to seeded CE-2026-1001
    c_resp = client.post(
        "/api/v1/complaints",
        headers={"Authorization": f"Bearer {citizen_token}"},
        json={
            "title": "Deep pothole near Central Metro Exit 2",
            "description": "Large asphalt crater causing two-wheelers to swerve near Central Metro Exit 2.",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "ward_or_zone": "Downtown District",
        },
    )
    assert c_resp.status_code == 201

    dups = client.get("/api/v1/admin/duplicates", headers={"Authorization": f"Bearer {admin_token}"})
    assert dups.status_code == 200
    items = dups.json()
    assert len(items) >= 1

    merge_resp = client.post(
        f"/api/v1/admin/duplicates/{items[0]['id']}/merge",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert merge_resp.status_code == 200
    assert merge_resp.json()["status"] == "merged"
