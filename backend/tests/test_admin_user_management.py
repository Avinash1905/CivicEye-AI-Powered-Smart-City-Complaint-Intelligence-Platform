"""Tests for admin user listing endpoint."""

from tests.conftest import login_as


def test_admin_can_list_users_filtered_by_role(client):
    admin_token = login_as(client, "admin@civiceye.demo")
    resp = client.get("/api/v1/users?role=worker", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp.status_code == 200
    assert len(resp.json()) >= 2
    assert all(u["role_name"] == "worker" for u in resp.json())
