"""Tests for /analytics/predictive endpoint."""

from tests.conftest import login_as


def test_predictive_analytics_structure(client):
    admin_token = login_as(client, "admin@civiceye.demo")
    resp = client.get("/api/v1/analytics/predictive", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    body = resp.json()
    assert "methodology" in body
    assert isinstance(body["hotspot_forecasts"], list)
    assert isinstance(body["preventive_recommendations"], list)
