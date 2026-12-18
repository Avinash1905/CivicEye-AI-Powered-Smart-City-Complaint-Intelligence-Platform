"""API tests for admin category creation and duplicate slug conflict handling."""

from tests.conftest import login_as


def test_admin_create_category_and_conflict(client):
    admin_token = login_as(client, "admin@civiceye.demo")
    payload = {
        "slug": "illegal_parking_test",
        "name": "Blocked Emergency Lane",
        "description": "Vehicles obstructing fire/ambulance access",
        "department": "Traffic & Safety",
        "sla_hours": 12,
        "default_priority": "high",
    }
    r1 = client.post("/api/v1/admin/categories", headers={"Authorization": f"Bearer {admin_token}"}, json=payload)
    assert r1.status_code == 201, r1.text
    assert r1.json()["slug"] == "illegal_parking_test"

    r2 = client.post("/api/v1/admin/categories", headers={"Authorization": f"Bearer {admin_token}"}, json=payload)
    assert r2.status_code == 409
