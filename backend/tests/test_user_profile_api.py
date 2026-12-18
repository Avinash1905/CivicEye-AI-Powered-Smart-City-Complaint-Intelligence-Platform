"""Tests for /users/me profile GET and PATCH."""

from tests.conftest import login_as


def test_get_and_update_my_profile(client):
    token = login_as(client, "citizen@civiceye.demo")
    me = client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200

    upd = client.patch(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {token}"},
        json={"phone": "+919999900000"},
    )
    assert upd.status_code == 200
    assert upd.json()["phone"] == "+919999900000"
