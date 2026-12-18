"""Tests for /auth/me and /auth/logout endpoints."""

from tests.conftest import login_as


def test_auth_me_and_logout(client):
    token = login_as(client, "citizen@civiceye.demo")
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "citizen@civiceye.demo"

    out = client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {token}"})
    assert out.status_code == 200
