"""Comprehensive Workspace Reset Integrity, Transaction Safety & RBAC Tests."""

from sqlalchemy import event

from app.api.v1.endpoints import workspace as workspace_module
from app.core.security import hash_password
from app.models.recommendation import CounselingNote, Notification
from app.models.student import Student
from app.models.user import User
from app.tests.conftest import auth_headers


def test_reset_workspace_with_many_students_never_nulls_user_id(client, db_session, seeded_env):
    """Covers Scenarios 1, 3, 5, and 6: 12+ students with child rows reset cleanly with zero NULL user_id SQL."""
    admin_headers = auth_headers(client, "admin", "admin123")

    # Add 12 additional student records (matching the production failure scale) + notes & notifications
    counselor = seeded_env["counselor"]
    for idx in range(12):
        u = User(
            username=f"batch.student.{idx}",
            email=f"batch{idx}@unc.edu.ph",
            full_name=f"Batch Student {idx}",
            password_hash=hash_password("student123"),
            role="student",
            is_active=True,
        )
        db_session.add(u)
        db_session.flush()
        st = Student(
            student_number=f"G10-2026-9{idx:03d}",
            user_id=u.id,
            assigned_counselor_id=counselor.id,
            section="Einstein",
        )
        db_session.add(st)
        db_session.flush()
        db_session.add(
            CounselingNote(
                student_id=st.id,
                counselor_id=counselor.id,
                counselor_name=counselor.full_name,
                summary="Consultation note before reset",
                discussed_strands=["STEM"],
            )
        )
        db_session.add(
            Notification(
                user_id=u.id,
                title="Exam Scheduled",
                body="Scheduled notice",
            )
        )
    db_session.commit()

    # Spy on every SQL statement executed during reset to guarantee zero `UPDATE students SET user_id = NULL`
    executed_sql: list[str] = []

    def _capture_sql(_conn, _cursor, statement, _parameters, _context, _executemany):
        executed_sql.append(statement)

    engine = db_session.get_bind()
    event.listen(engine, "before_cursor_execute", _capture_sql)
    try:
        reset_resp = client.post("/api/v1/workspace/reset", headers=admin_headers)
    finally:
        event.remove(engine, "before_cursor_execute", _capture_sql)

    assert reset_resp.status_code == 200, reset_resp.text
    assert reset_resp.json() == {"ok": True}

    # Verify NO SQL statement attempted to set students.user_id = NULL
    bad_updates = [
        sql for sql in executed_sql if "UPDATE students" in sql and "user_id" in sql
    ]
    assert bad_updates == [], f"Unexpected UPDATE students user_id SQL emitted: {bad_updates}"

    # Verify zero students have NULL user_id and non-admin student records are cleanly removed
    assert db_session.query(Student).filter(Student.user_id.is_(None)).count() == 0
    assert db_session.query(Student).count() == 0
    assert db_session.query(User).filter(User.role != "admin").count() == 0
    assert db_session.query(User).filter(User.role == "admin").count() == 1

    # Scenario 6: Workspace state retrieval works cleanly after reset
    state_resp = client.get("/api/v1/workspace/state", headers=admin_headers)
    assert state_resp.status_code == 200, state_resp.text
    body = state_resp.json()
    assert len(body["users"]) == 1
    assert body["users"][0]["role"] == "admin"
    assert body["students"] == []
    assert body["schedules"] == []
    assert body["aptitudeQuestions"] == []
    assert body["activityLogs"] == []


def test_reset_already_empty_workspace_is_idempotent(client, seeded_env):
    """Covers Scenario 2: Resetting an already-empty workspace succeeds cleanly."""
    admin_headers = auth_headers(client, "admin", "admin123")
    first = client.post("/api/v1/workspace/reset", headers=admin_headers)
    assert first.status_code == 200

    second = client.post("/api/v1/workspace/reset", headers=admin_headers)
    assert second.status_code == 200
    assert second.json() == {"ok": True}


def test_reset_preserves_other_admin_users_and_their_records(client, db_session, seeded_env):
    """Covers Scenario 4: Records owned by preserved admin users remain untouched with intact user_id."""
    other_admin = User(
        username="admin.two",
        email="admin2@unc.edu.ph",
        full_name="Second Administrator",
        password_hash=hash_password("admin123"),
        role="admin",
        is_active=True,
    )
    db_session.add(other_admin)
    db_session.flush()
    admin_owned_student = Student(
        student_number="G10-2026-ADM1",
        user_id=other_admin.id,
        assigned_counselor_id=seeded_env["counselor"].id,
        section="Newton",
    )
    db_session.add(admin_owned_student)
    db_session.commit()

    admin_headers = auth_headers(client, "admin", "admin123")
    resp = client.post("/api/v1/workspace/reset", headers=admin_headers)
    assert resp.status_code == 200, resp.text

    db_session.expire_all()
    preserved_admin = db_session.query(User).filter(User.id == other_admin.id).first()
    preserved_student = (
        db_session.query(Student).filter(Student.student_number == "G10-2026-ADM1").first()
    )
    assert preserved_admin is not None
    assert preserved_student is not None
    assert preserved_student.user_id == other_admin.id
    # Nullable assigned_counselor_id pointing to deleted counselor is safely cleared to None
    assert preserved_student.assigned_counselor_id is None


def test_orm_user_delete_cascades_student_without_nulling_user_id(db_session, seeded_env):
    """Verifies User.student_profile ORM cascade deletes child Student rather than setting user_id=NULL."""
    student_user = db_session.query(User).filter(User.id == seeded_env["s1_user"].id).first()
    assert student_user is not None
    student_id = seeded_env["st1"].id

    db_session.delete(student_user)
    db_session.commit()

    assert db_session.query(Student).filter(Student.id == student_id).first() is None
    assert db_session.query(Student).filter(Student.user_id.is_(None)).count() == 0


def test_failed_reset_rolls_back_all_database_changes(client, db_session, seeded_env, monkeypatch):
    """Covers Scenario 7: If an exception occurs mid-reset, transaction rolls back completely."""
    admin_headers = auth_headers(client, "admin", "admin123")
    before_user_count = db_session.query(User).count()
    before_student_count = db_session.query(Student).count()
    assert before_student_count >= 2

    def _boom(*_args, **_kwargs):
        raise RuntimeError("Simulated mid-transaction failure")

    monkeypatch.setattr(workspace_module, "_write_bucket", _boom)

    resp = client.post("/api/v1/workspace/reset", headers=admin_headers)
    assert resp.status_code == 500

    db_session.expire_all()
    assert db_session.query(User).count() == before_user_count
    assert db_session.query(Student).count() == before_student_count
    assert db_session.query(Student).filter(Student.user_id.is_(None)).count() == 0


def test_reset_requires_admin_authentication_and_authorization(client, seeded_env):
    """Covers Scenario 8: Unauthenticated -> 401; Student or Counselor -> 403."""
    assert client.post("/api/v1/workspace/reset").status_code == 401

    student_headers = auth_headers(client, "maya.santos", "student123")
    assert client.post("/api/v1/workspace/reset", headers=student_headers).status_code == 403

    counselor_headers = auth_headers(client, "counselor", "counselor123")
    assert client.post("/api/v1/workspace/reset", headers=counselor_headers).status_code == 403
