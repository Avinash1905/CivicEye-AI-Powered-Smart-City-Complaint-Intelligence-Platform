"""Tests for /admin/export/csv endpoint."""

from tests.conftest import login_as


def test_admin_csv_export_returns_csv(client):
    admin_token = login_as(client, "admin@civiceye.demo")
    resp = client.get("/api/v1/admin/export/csv", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    assert "text/csv" in resp.headers.get("content-type", "")
    assert "Tracking Code" in resp.text
