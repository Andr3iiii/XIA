"""Phase 2 Security Tests: Unified Auth, Salted Password Hashing, Server-Enforced RBAC & Ownership."""

from app.tests.conftest import auth_headers


def test_unified_login_and_role_detection(client, seeded_env):
    resp = client.post("/api/v1/auth/login", json={"identifier": "maya.santos", "password": "student123"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["user"]["role"] == "student"
    assert body["access_token"]
    assert body["refresh_token"]

    # Bad password fails with 401
    bad = client.post("/api/v1/auth/login", json={"identifier": "maya.santos", "password": "wrong"})
    assert bad.status_code == 401


def test_student_cannot_access_other_student_or_admin_routes(client, seeded_env):
    s1_headers = auth_headers(client, "maya.santos", "student123")
    st2_id = seeded_env["st2"].id

    # Cross-student profile access MUST return 403
    cross_resp = client.get(f"/api/v1/students/{st2_id}", headers=s1_headers)
    assert cross_resp.status_code == 403

    # Student attempting to overwrite official academic records MUST return 403
    grade_patch = client.put(
        f"/api/v1/students/{seeded_env['st1'].id}/academic-records",
        headers=s1_headers,
        json={"records": []},
    )
    assert grade_patch.status_code == 403

    # Student accessing Master Admin users endpoint MUST return 403
    admin_resp = client.get("/api/v1/admin/users", headers=s1_headers)
    assert admin_resp.status_code == 403

    # Unauthenticated request MUST return 401
    unauth = client.get("/api/v1/students/me")
    assert unauth.status_code == 401


def test_admin_cannot_self_deactivate(client, seeded_env):
    admin_headers = auth_headers(client, "admin", "admin123")
    resp = client.patch(
        f"/api/v1/admin/users/{seeded_env['admin'].id}",
        headers=admin_headers,
        json={"is_active": False},
    )
    assert resp.status_code == 400
