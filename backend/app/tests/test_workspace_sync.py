"""Multi-Device Workspace Sync, Admin User Provisioning & Vercel CORS Tests."""

from app.tests.conftest import auth_headers


def test_vercel_preview_cors_and_workspace_sync_lifecycle(client, seeded_env):
    vercel_origin = "https://xia-eqybikudi-andr3iiii.vercel.app"

    # 1. Admin login with Vercel preview Origin header
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"identifier": "admin", "password": "admin123"},
        headers={"Origin": vercel_origin},
    )
    assert login_resp.status_code == 200
    assert login_resp.headers.get("access-control-allow-origin") == vercel_origin
    admin_headers = {
        "Authorization": f"Bearer {login_resp.json()['access_token']}",
        "Origin": vercel_origin,
    }

    # 2. Admin creates a brand-new student account (Argon2id hashed in DB)
    create_resp = client.post(
        "/api/v1/admin/users",
        headers=admin_headers,
        json={
            "username": "juan.delacruz",
            "email": "juan@unc.edu.ph",
            "full_name": "Juan Dela Cruz",
            "password": "secret123",
            "role": "student",
            "section": "Einstein",
        },
    )
    assert create_resp.status_code == 201, create_resp.text
    created = create_resp.json()
    assert created["student_number"] is not None

    # 3. Admin loads /workspace/state -> 200 OK with newly hydrated student & CORS header
    state_resp = client.get("/api/v1/workspace/state", headers=admin_headers)
    assert state_resp.status_code == 200, state_resp.text
    assert state_resp.headers.get("access-control-allow-origin") == vercel_origin
    state_data = state_resp.json()
    juan_record = next(
        (s for s in state_data["students"] if s["email"] == "juan@unc.edu.ph"), None
    )
    assert juan_record is not None
    assert juan_record["adviser"]

    # 4. Admin/Counselor syncs a schedule for Section Einstein
    schedule_payload = [
        {
            "id": "sch-test-1",
            "type": "exam",
            "title": "Grade 10 Scheduled Assessment",
            "assessmentType": "both",
            "date": "2026-12-10",
            "startTime": "09:00",
            "endTime": "11:00",
            "venue": "Computer Lab",
            "targetMode": "section",
            "targetSection": "Einstein",
            "targetStudentIds": [created["student_number"]],
            "targetStudentNames": ["Juan Dela Cruz"],
            "createdBy": "System Administrator",
            "createdAt": "2026-12-03T00:00:00Z",
        }
    ]
    sync_resp = client.put(
        "/api/v1/workspace/sync/schedules",
        headers=admin_headers,
        json=schedule_payload,
    )
    assert sync_resp.status_code == 200

    # 5. Student signs in from another device and receives ONLY their scoped state + schedule
    student_headers = auth_headers(client, "juan.delacruz", "secret123")
    st_state = client.get("/api/v1/workspace/state", headers=student_headers)
    assert st_state.status_code == 200
    st_body = st_state.json()
    assert len(st_body["users"]) == 1
    assert len(st_body["students"]) == 1
    assert st_body["students"][0]["email"] == "juan@unc.edu.ph"
    assert len(st_body["schedules"]) == 1
    assert st_body["schedules"][0]["id"] == "sch-test-1"

    # 6. Student cannot overwrite schedules (RBAC 403)
    forbid = client.put(
        "/api/v1/workspace/sync/schedules",
        headers=student_headers,
        json=[],
    )
    assert forbid.status_code == 403
