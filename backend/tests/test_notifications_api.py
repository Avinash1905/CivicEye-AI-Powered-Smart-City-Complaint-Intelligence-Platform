"""API tests for notifications listing and read-state transitions."""

from tests.conftest import login_as


def test_notifications_list_and_mark_all_read(client):
    token = login_as(client, "citizen@civiceye.demo")
    res = client.get("/api/v1/notifications", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    body = res.json()
    assert "unread_count" in body
    assert isinstance(body["items"], list)

    mark_all = client.post("/api/v1/notifications/read-all", headers={"Authorization": f"Bearer {token}"})
    assert mark_all.status_code == 200
    assert "marked_read" in mark_all.json()

    after = client.get("/api/v1/notifications", headers={"Authorization": f"Bearer {token}"})
    assert after.json()["unread_count"] == 0
