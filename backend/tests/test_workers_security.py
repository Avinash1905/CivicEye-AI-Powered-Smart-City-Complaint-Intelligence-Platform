"""RBAC tests ensuring field workers can only update their own assigned tasks."""

from tests.conftest import login_as


def test_worker_cannot_update_other_workers_task(client):
    worker1_token = login_as(client, "worker1@civiceye.demo")
    worker2_token = login_as(client, "worker2@civiceye.demo")

    tasks1 = client.get("/api/v1/workers/my-tasks", headers={"Authorization": f"Bearer {worker1_token}"}).json()
    active_task = next(t for t in tasks1 if t["is_active"])

    resp = client.patch(
        f"/api/v1/workers/tasks/{active_task['assignment_id']}",
        headers={"Authorization": f"Bearer {worker2_token}"},
        json={"status": "in_progress"},
    )
    assert resp.status_code == 403
