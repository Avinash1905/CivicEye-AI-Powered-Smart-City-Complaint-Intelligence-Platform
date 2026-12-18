"""Security, upload validation, and password recovery tests."""

from io import BytesIO
from tests.conftest import login_as


def test_reject_disallowed_file_extension(client):
    token = login_as(client, "citizen@civiceye.demo")
    comp = client.post(
        "/api/v1/complaints",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "title": "Broken sidewalk railing",
            "description": "Pedestrian railing damaged near bus stop.",
            "latitude": 28.615,
            "longitude": 77.211,
        },
    ).json()

    resp = client.post(
        f"/api/v1/complaints/{comp['id']}/media",
        headers={"Authorization": f"Bearer {token}"},
        data={"media_type": "image"},
        files={"file": ("malware.exe", BytesIO(b"MZ..."), "application/octet-stream")},
    )
    assert resp.status_code == 400


def test_forgot_password_does_not_leak_account_existence(client):
    r1 = client.post("/api/v1/auth/forgot-password", json={"email": "nonexistent@example.com"})
    r2 = client.post("/api/v1/auth/forgot-password", json={"email": "citizen@civiceye.demo"})
    assert r1.status_code == 200
    assert r2.status_code == 200
    assert r1.json()["message"] == r2.json()["message"]


def test_invalid_complaint_status_rejected(client):
    admin_token = login_as(client, "admin@civiceye.demo")
    complaints = client.get("/api/v1/complaints", headers={"Authorization": f"Bearer {admin_token}"}).json()["items"]
    comp_id = complaints[0]["id"]

    resp = client.patch(
        f"/api/v1/complaints/{comp_id}/status",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"status": "not_a_real_status"},
    )
    assert resp.status_code == 400
