"""Tests for /complaints/{id}/ai-analysis endpoint."""

from tests.conftest import login_as


def test_get_complaint_ai_analysis(client):
    token = login_as(client, "citizen@civiceye.demo")
    complaints = client.get("/api/v1/complaints", headers={"Authorization": f"Bearer {token}"}).json()["items"]
    comp_id = complaints[0]["id"]

    resp = client.get(f"/api/v1/complaints/{comp_id}/ai-analysis", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert len(resp.json()) >= 1
    assert "model_name" in resp.json()[0]
