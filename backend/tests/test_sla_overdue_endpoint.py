"""Tests for /admin/sla-overdue endpoint."""

from tests.conftest import login_as


def test_admin_sla_overdue_endpoint(client):
    citizen_token = login_as(client, "citizen@civiceye.demo")
    admin_token = login_as(client, "admin@civiceye.demo")

    denied = client.get("/api/v1/admin/sla-overdue", headers={"Authorization": f"Bearer {citizen_token}"})
    assert denied.status_code == 403

    ok = client.get("/api/v1/admin/sla-overdue", headers={"Authorization": f"Bearer {admin_token}"})
    assert ok.status_code == 200
    assert "count" in ok.json()
    assert isinstance(ok.json()["items"], list)
