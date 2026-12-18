"""Tests for /analytics/summary RBAC and metrics."""

from tests.conftest import login_as


def test_analytics_summary_requires_admin_or_worker(client):
    citizen_token = login_as(client, "citizen@civiceye.demo")
    admin_token = login_as(client, "admin@civiceye.demo")

    assert client.get("/api/v1/analytics/summary", headers={"Authorization": f"Bearer {citizen_token}"}).status_code == 403
    ok = client.get("/api/v1/analytics/summary", headers={"Authorization": f"Bearer {admin_token}"})
    assert ok.status_code == 200
    assert "total_complaints" in ok.json()
