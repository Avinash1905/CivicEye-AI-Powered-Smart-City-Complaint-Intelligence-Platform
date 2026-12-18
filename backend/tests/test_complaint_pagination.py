"""Tests for complaint listing pagination parameters."""

from tests.conftest import login_as


def test_complaints_pagination(client):
    token = login_as(client, "admin@civiceye.demo")
    resp = client.get("/api/v1/complaints?skip=0&limit=2", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["items"]) <= 2
    assert body["limit"] == 2
    assert body["total"] >= 6
