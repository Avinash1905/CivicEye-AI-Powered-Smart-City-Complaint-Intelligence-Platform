"""Tests for admin assignment, severity override, worker task workflow, and citizen feedback."""

from tests.conftest import login_as


def test_admin_assign_worker_and_resolve_workflow(client):
    citizen_token = login_as(client, "citizen@civiceye.demo")
    admin_token = login_as(client, "admin@civiceye.demo")
    worker_token = login_as(client, "worker1@civiceye.demo")

    # 1. Citizen creates complaint
    comp_resp = client.post(
        "/api/v1/complaints",
        headers={"Authorization": f"Bearer {citizen_token}"},
        json={
            "title": "Waterlogging outside East Clinic",
            "description": "Blocked drain causing stagnant water in front of East Clinic entrance.",
            "latitude": 28.6180,
            "longitude": 77.2290,
            "ward_or_zone": "East Hub",
        },
    )
    assert comp_resp.status_code == 201
    comp_id = comp_resp.json()["id"]

    # 2. Admin overrides severity
    sev_resp = client.patch(
        f"/api/v1/admin/complaints/{comp_id}/severity",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"priority": "critical", "severity_score": 94.0, "note": "Hospital entrance blocked"},
    )
    assert sev_resp.status_code == 200
    assert sev_resp.json()["priority"] == "critical"

    # 3. Admin lists workers and assigns FW-101
    workers_resp = client.get("/api/v1/workers", headers={"Authorization": f"Bearer {admin_token}"})
    assert workers_resp.status_code == 200
    fw1 = next(w for w in workers_resp.json() if w["employee_code"] == "FW-101")

    assign_resp = client.post(
        f"/api/v1/complaints/{comp_id}/assign",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"worker_id": fw1["id"], "instructions": "Clear drain grate immediately."},
    )
    assert assign_resp.status_code == 200
    assert assign_resp.json()["status"] == "assigned"

    # 4. Worker sees task and resolves it
    tasks_resp = client.get("/api/v1/workers/my-tasks", headers={"Authorization": f"Bearer {worker_token}"})
    assert tasks_resp.status_code == 200
    my_task = next(t for t in tasks_resp.json() if t["complaint"]["id"] == comp_id)

    upd_resp = client.patch(
        f"/api/v1/workers/tasks/{my_task['assignment_id']}",
        headers={"Authorization": f"Bearer {worker_token}"},
        json={"status": "resolved", "resolution_notes": "Cleared grate and verified water flow."},
    )
    assert upd_resp.status_code == 200
    assert upd_resp.json()["status"] == "resolved"

    # 5. Citizen submits feedback
    fb_resp = client.post(
        f"/api/v1/complaints/{comp_id}/feedback",
        headers={"Authorization": f"Bearer {citizen_token}"},
        json={"rating": 5, "comment": "Fast emergency response!", "was_resolved_satisfactorily": True},
    )
    assert fb_resp.status_code == 201
    assert fb_resp.json()["rating"] == 5

    # 6. Analytics & Predictive endpoints work for Admin
    pred = client.get("/api/v1/analytics/predictive", headers={"Authorization": f"Bearer {admin_token}"})
    assert pred.status_code == 200
    assert "hotspot_forecasts" in pred.json()
