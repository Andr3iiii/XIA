"""Multi-Device Workspace Sync, Null-Safety, RBAC & Vercel CORS Tests."""

from app.models.recommendation import SystemSetting
from app.models.student import Student
from app.tests.conftest import auth_headers


def test_vercel_prod_and_preview_cors_preflight(client, seeded_env):
    for origin in [
        "https://xia-pi.vercel.app",
        "https://xia-eqybikudi-andr3iiii.vercel.app",
    ]:
        preflight = client.options(
            "/api/v1/workspace/state",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "authorization,content-type",
            },
        )
        assert preflight.status_code == 200
        assert preflight.headers.get("access-control-allow-origin") == origin


def test_vercel_preview_cors_and_workspace_sync_lifecycle(client, seeded_env):
    vercel_origin = "https://xia-pi.vercel.app"

    # 1. Unauthenticated /workspace/state MUST return 401
    unauth = client.get("/api/v1/workspace/state")
    assert unauth.status_code == 401

    # 2. Admin login with Vercel Origin header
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

    # 3. Admin creates a brand-new student account (Argon2id hashed in DB)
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

    # 4. Admin loads /workspace/state -> 200 OK with newly hydrated student & expected shape
    state_resp = client.get("/api/v1/workspace/state", headers=admin_headers)
    assert state_resp.status_code == 200, state_resp.text
    assert state_resp.headers.get("access-control-allow-origin") == vercel_origin
    state_data = state_resp.json()
    juan_record = next(
        (s for s in state_data["students"] if s["email"] == "juan@unc.edu.ph"), None
    )
    assert juan_record is not None
    for required_key in [
        "id",
        "studentId",
        "userId",
        "fullName",
        "email",
        "gradeLevel",
        "section",
        "academicYear",
        "school",
        "adviser",
        "assignedCounselorId",
        "avatarInitials",
        "contactNumber",
        "guardianName",
        "guardianContact",
        "bio",
        "academics",
        "aptitudeStatus",
        "interestStatus",
        "pathwayStatus",
        "draft",
        "consultationStatus",
        "counselorNotes",
        "history",
        "notifications",
    ]:
        assert required_key in juan_record, f"Missing expected key: {required_key}"
    assert juan_record["adviser"]
    assert len(juan_record["academics"]) == 7

    # 5. Admin/Counselor syncs a schedule for Section Einstein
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

    # 6. Student signs in from another device and receives ONLY their scoped state + schedule
    student_headers = auth_headers(client, "juan.delacruz", "secret123")
    st_state = client.get("/api/v1/workspace/state", headers=student_headers)
    assert st_state.status_code == 200
    st_body = st_state.json()
    assert len(st_body["users"]) == 1
    assert len(st_body["students"]) == 1
    assert st_body["students"][0]["email"] == "juan@unc.edu.ph"
    assert len(st_body["schedules"]) == 1
    assert st_body["schedules"][0]["id"] == "sch-test-1"

    # 7. Student cannot overwrite schedules or settings (RBAC 403)
    assert (
        client.put("/api/v1/workspace/sync/schedules", headers=student_headers, json=[]).status_code
        == 403
    )
    assert (
        client.put("/api/v1/workspace/sync/settings", headers=student_headers, json={}).status_code
        == 403
    )


def test_workspace_state_handles_missing_and_incomplete_student_fields(client, db_session, seeded_env):
    # Clear optional fields on an existing Student row to verify safe fallback hydration
    st2 = db_session.query(Student).filter(Student.id == seeded_env["st2"].id).first()
    assert st2 is not None
    st2.adviser = ""
    st2.guardian_name = ""
    st2.contact_number = ""
    st2.guardian_contact = ""
    st2.bio = ""
    st2.assigned_counselor_id = None
    # Also store an incomplete partial dict in ws_students to verify safe merging
    db_session.add(
        SystemSetting(
            key="ws_students",
            value={
                "items": [
                    {
                        "userId": st2.user_id,
                        "studentId": st2.student_number,
                        "notifications": None,
                        "academics": None,
                        "draft": None,
                    }
                ]
            },
        )
    )
    db_session.commit()

    admin_headers = auth_headers(client, "admin", "admin123")
    resp = client.get("/api/v1/workspace/state", headers=admin_headers)
    assert resp.status_code == 200, resp.text
    students = resp.json()["students"]
    hydrated = next(s for s in students if s["studentId"] == st2.student_number)
    assert hydrated["adviser"] == "Assigned Class Adviser"
    assert hydrated["assignedCounselorId"] == "unassigned"
    assert hydrated["notifications"] == []
    assert isinstance(hydrated["draft"], dict)
    assert len(hydrated["academics"]) == 7
