"""Tests for citizen reopening a resolved complaint."""

from tests.conftest import login_as


def test_citizen_can_reopen_own_resolved_complaint(client):
    citizen_token = login_as(client, "citizen@civiceye.demo")
    complaints = client.get("/api/v1/complaints", headers={"Authorization": f"Bearer {citizen_token}"}).json()["items"]
    resolved_comp = next(c for c in complaints if c["status"] == "resolved")

    resp = client.patch(
        f"/api/v1/complaints/{resolved_comp['id']}/status",
        headers={"Authorization": f"Bearer {citizen_token}"},
        json={"status": "reopened", "note": "Issue recurred after rain."},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "reopened"
