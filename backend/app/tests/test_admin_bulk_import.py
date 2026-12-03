"""Tests for Admin Bulk Student Directory CSV/Excel Import Endpoint."""

from app.models.student import Student
from app.models.user import User
from app.tests.conftest import auth_headers


def test_bulk_import_creates_students_with_email_username_and_id_password(client, db_session, seeded_env):
    admin_headers = auth_headers(client, "admin", "admin123")

    resp = client.post(
        "/api/v1/admin/users/bulk-import",
        headers=admin_headers,
        json={
            "users": [
                {
                    "row_number": 2,
                    "full_name": "Maria Clara Santos",
                    "email": "Maria.Santos@unc.edu.ph",
                    "student_number": "2026-0101",
                    "role": "student",
                    "section": "Grade 10 - Einstein",
                    "is_active": True,
                },
                {
                    "row_number": 3,
                    "full_name": "Juan Miguel Dela Cruz",
                    "email": "juan.delacruz@unc.edu.ph",
                    "student_number": "2026-0102",
                    "role": "student",
                    "section": "Newton",
                    "is_active": True,
                },
            ]
        },
    )

    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["created_count"] == 2
    assert body["skipped_count"] == 0

    maria = db_session.query(User).filter(User.email == "maria.santos@unc.edu.ph").first()
    assert maria is not None
    assert maria.username == "maria.santos@unc.edu.ph"
    maria_student = db_session.query(Student).filter(Student.user_id == maria.id).first()
    assert maria_student is not None
    assert maria_student.student_number == "2026-0101"
    assert maria_student.section == "Einstein"

    # Imported student can immediately log in using email as username and ID number as password
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"identifier": "maria.santos@unc.edu.ph", "password": "2026-0101"},
    )
    assert login_resp.status_code == 200, login_resp.text
    assert login_resp.json()["user"]["username"] == "maria.santos@unc.edu.ph"
    assert login_resp.json()["user"]["student_number"] == "2026-0101"

    # Workspace state immediately reflects imported users and hydrated student records
    ws_resp = client.get("/api/v1/workspace/state", headers=admin_headers)
    assert ws_resp.status_code == 200
    ws_users = ws_resp.json()["users"]
    maria_ws = next((u for u in ws_users if u["email"] == "maria.santos@unc.edu.ph"), None)
    assert maria_ws is not None
    assert maria_ws["titleOrSection"] == "Grade 10 - Einstein"
    assert maria_ws["studentId"] == "2026-0101"


def test_bulk_import_skips_duplicates_and_invalid_rows(client, db_session, seeded_env):
    admin_headers = auth_headers(client, "admin", "admin123")

    resp = client.post(
        "/api/v1/admin/users/bulk-import",
        headers=admin_headers,
        json={
            "users": [
                {
                    "row_number": 2,
                    "full_name": "Valid Student",
                    "email": "valid.student@unc.edu.ph",
                    "student_number": "2026-0201",
                    "role": "student",
                    "section": "Rizal",
                },
                {
                    "row_number": 3,
                    "full_name": "Duplicate Email In Batch",
                    "email": "valid.student@unc.edu.ph",
                    "student_number": "2026-0202",
                    "role": "student",
                    "section": "Rizal",
                },
                {
                    "row_number": 4,
                    "full_name": "Duplicate Student ID",
                    "email": "other.student@unc.edu.ph",
                    "student_number": "2026-0201",
                    "role": "student",
                    "section": "Rizal",
                },
                {
                    "row_number": 5,
                    "full_name": "Short ID Student",
                    "email": "short.id@unc.edu.ph",
                    "student_number": "123",
                    "role": "student",
                    "section": "Rizal",
                },
                {
                    "row_number": 6,
                    "full_name": "Bad Email Student",
                    "email": "not-an-email",
                    "student_number": "2026-0205",
                    "role": "student",
                    "section": "Rizal",
                },
            ]
        },
    )

    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["created_count"] == 1
    assert body["skipped_count"] == 4
    assert {item["row_number"] for item in body["skipped"]} == {3, 4, 5, 6}


def test_bulk_import_requires_admin_role(client, seeded_env):
    counselor_headers = auth_headers(client, "counselor", "counselor123")
    resp = client.post(
        "/api/v1/admin/users/bulk-import",
        headers=counselor_headers,
        json={
            "users": [
                {
                    "full_name": "Unauthorized Import",
                    "email": "unauth@unc.edu.ph",
                    "student_number": "2026-9999",
                    "role": "student",
                }
            ]
        },
    )
    assert resp.status_code == 403
