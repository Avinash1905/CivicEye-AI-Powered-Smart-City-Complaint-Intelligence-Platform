"""Tests for citizen feedback validation rules."""

from tests.conftest import login_as


def test_feedback_rejected_before_resolution(client):
    citizen_token = login_as(client, "citizen@civiceye.demo")
    created = client.post(
        "/api/v1/complaints",
        headers={"Authorization": f"Bearer {citizen_token}"},
        json={
            "title": "Garbage bin overflowing near Gate 3",
            "description": "Uncollected waste bin near park entrance.",
            "latitude": 28.612,
            "longitude": 77.208,
        },
    ).json()

    resp = client.post(
        f"/api/v1/complaints/{created['id']}/feedback",
        headers={"Authorization": f"Bearer {citizen_token}"},
        json={"rating": 4, "comment": "Too early", "was_resolved_satisfactorily": True},
    )
    assert resp.status_code == 400
