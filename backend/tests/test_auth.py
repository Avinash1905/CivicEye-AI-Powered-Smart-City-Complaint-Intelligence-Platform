"""Authentication, token refresh, password reset, and RBAC permission tests."""

from tests.conftest import login_as


def test_health_endpoint(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "healthy"


def test_citizen_registration_and_login(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "newcitizen@example.com",
            "full_name": "Maya Lin",
            "password": "StrongPassword123!",
            "phone": "+15550192",
        },
    )
    assert reg.status_code == 201, reg.text
    data = reg.json()
    assert data["user"]["role_name"] == "citizen"
    assert "access_token" in data
    assert "refresh_token" in data

    # Duplicate email rejected
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "email": "newcitizen@example.com",
            "full_name": "Maya Lin",
            "password": "StrongPassword123!",
        },
    )
    assert dup.status_code == 409

    # Refresh token works
    ref = client.post("/api/v1/auth/refresh", json={"refresh_token": data["refresh_token"]})
    assert ref.status_code == 200
    assert ref.json()["access_token"]

    # New user can sign in with mixed-case / whitespace email
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": " NewCitizen@Example.COM ", "password": "StrongPassword123!"},
    )
    assert login_resp.status_code == 200, login_resp.text
    assert login_resp.json()["user"]["email"] == "newcitizen@example.com"


def test_role_based_access_control(client):
    citizen_token = login_as(client, "citizen@civiceye.demo")
    worker_token = login_as(client, "worker1@civiceye.demo")
    admin_token = login_as(client, "admin@civiceye.demo")

    # Citizen cannot access admin audit logs
    r1 = client.get("/api/v1/admin/audit-logs", headers={"Authorization": f"Bearer {citizen_token}"})
    assert r1.status_code == 403

    # Worker cannot access admin CSV export
    r2 = client.get("/api/v1/admin/export/csv", headers={"Authorization": f"Bearer {worker_token}"})
    assert r2.status_code == 403

    # Admin can access audit logs
    r3 = client.get("/api/v1/admin/audit-logs", headers={"Authorization": f"Bearer {admin_token}"})
    assert r3.status_code == 200
