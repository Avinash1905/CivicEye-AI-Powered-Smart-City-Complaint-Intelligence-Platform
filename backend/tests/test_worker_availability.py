"""Tests for field worker availability & GPS update endpoint."""

from tests.conftest import login_as


def test_worker_update_availability(client):
    worker_token = login_as(client, "worker1@civiceye.demo")
    resp = client.patch(
        "/api/v1/workers/availability",
        headers={"Authorization": f"Bearer {worker_token}"},
        json={"is_available": False, "current_latitude": 28.6200, "current_longitude": 77.2150},
    )
    assert resp.status_code == 200
    assert resp.json()["is_available"] is False
    assert resp.json()["current_latitude"] == 28.62
