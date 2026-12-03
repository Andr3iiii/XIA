"""Multi-device PostgreSQL Workspace Sync API (JWT + RBAC protected)."""

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_roles
from app.core.database import get_db
from app.models.assessment import (
    AptitudeAttempt,
    AptitudeResponse,
    InterestAttempt,
    InterestResponse,
    QuestionImportBatch,
)
from app.models.recommendation import (
    CounselingNote,
    Notification,
    Recommendation,
    RecommendationReport,
    RecommendationStrandScore,
    ShapExplanation,
    SystemSetting,
)
from app.models.student import (
    AcademicRecord,
    PathwayPreference,
    PhysicalAthleticProfile,
    Student,
)
from app.models.user import AuditLog, RefreshToken, User

router = APIRouter(prefix="/workspace", tags=["Workspace Sync"])

BUCKET_KEY_MAP = {
    "students": "ws_students",
    "aptitude_questions": "ws_aptitude_questions",
    "interest_questions": "ws_interest_questions",
    "schedules": "ws_schedules",
    "activity_logs": "ws_activity_logs",
    "settings": "ws_settings",
}


def _read_bucket(db: Session, key: str, default: Any) -> Any:
    row = db.query(SystemSetting).filter(SystemSetting.key == key).first()
    if row is None or row.value is None:
        return default
    if isinstance(row.value, dict) and "items" in row.value:
        return row.value["items"]
    return row.value


def _read_list_bucket(db: Session, key: str) -> List[Any]:
    value = _read_bucket(db, key, [])
    return list(value) if isinstance(value, list) else []


def _write_bucket(db: Session, key: str, payload: Any, *, commit: bool = True) -> None:
    wrapped = {"items": payload} if isinstance(payload, list) else payload
    row = db.query(SystemSetting).filter(SystemSetting.key == key).first()
    if row is None:
        db.add(SystemSetting(key=key, value=wrapped))
    else:
        row.value = wrapped
    if commit:
        db.commit()


def _serialize_db_user(u: User, st: Optional[Student]) -> Dict[str, Any]:
    section = st.section if st and st.section else None
    title_or_section = (
        f"Grade 10 - {section}"
        if u.role == "student" and section
        else ("Master Administrator" if u.role == "admin" else "Guidance Counselor")
    )
    return {
        "id": u.id,
        "username": u.username,
        "email": u.email,
        "password": "",
        "fullName": u.full_name or "",
        "role": u.role,
        "status": "active" if u.is_active else "inactive",
        "avatarInitials": u.avatar_initials or "ST",
        "titleOrSection": title_or_section,
        "studentId": st.student_number if st else None,
        "createdAt": u.created_at.isoformat() if u.created_at else "",
        "lastLoginAt": u.last_login_at.isoformat() if u.last_login_at else "Never",
    }


def _build_default_student_record(u: User, st: Student) -> Dict[str, Any]:
    now = u.created_at.isoformat() if u.created_at else ""
    academic_year = st.academic_year or "2025-2026"
    subjects = [
        ("math", "Mathematics 10", "Grade 10 Math Faculty"),
        ("science", "Science 10", "Grade 10 Science Faculty"),
        ("english", "English 10", "Grade 10 English Faculty"),
        ("ict", "ICT & Computer Systems", "Grade 10 ICT Faculty"),
        ("filipino", "Filipino 10", "Grade 10 Filipino Faculty"),
        ("social_studies", "Araling Panlipunan (Social Studies)", "Grade 10 AP Faculty"),
        ("tle_business", "TLE — Entrepreneurship & Applied Skills", "Grade 10 TLE Faculty"),
    ]
    academics = [
        {
            "id": f"{st.student_number}-{code}",
            "subjectCode": code,
            "subjectName": name,
            "academicYear": academic_year,
            "gradingPeriod": "SY Final (Q1–Q4)",
            "q1": 85,
            "q2": 85,
            "q3": 85,
            "q4": 85,
            "finalGrade": 85,
            "teacher": teacher,
            "remarks": "Passed",
        }
        for code, name, teacher in subjects
    ]
    name_parts = (u.full_name or "").strip().split()
    first_name = name_parts[0] if name_parts else "Student"

    return {
        "id": st.student_number,
        "studentId": st.student_number,
        "userId": u.id,
        "assignedCounselorId": st.assigned_counselor_id or "unassigned",
        "fullName": u.full_name or "",
        "email": u.email or "",
        "contactNumber": st.contact_number or "",
        "avatarInitials": u.avatar_initials or "ST",
        "gradeLevel": st.grade_level or "Grade 10",
        "section": st.section or "Einstein",
        "academicYear": academic_year,
        "school": st.school or "University of Nueva Caceres",
        "adviser": st.adviser or "Assigned Class Adviser",
        "guardianName": st.guardian_name or f"Parent / Guardian of {first_name}",
        "guardianContact": st.guardian_contact or "",
        "bio": st.bio or "",
        "academics": academics,
        "aptitudeStatus": "not_started",
        "interestStatus": "not_started",
        "pathwayStatus": "not_started",
        "aptitudeResult": None,
        "interestResult": None,
        "pathwayPreference": None,
        "draft": {
            "aptitudeAnswers": {},
            "aptitudeCurrentIndex": 0,
            "interestResponses": {},
            "interestCurrentPage": 0,
            "updatedAt": now,
        },
        "consultationStatus": "pending",
        "counselorNotes": [],
        "history": [],
        "notifications": [],
    }


def _merge_student_record(u: User, st: Student, existing: Dict[str, Any]) -> Dict[str, Any]:
    """Merge an existing workspace student dict over safe defaults without mutating in place."""
    defaults = _build_default_student_record(u, st)
    merged: Dict[str, Any] = {**defaults, **existing}

    # Authoritative identity fields come from PostgreSQL User/Student tables
    merged["id"] = st.student_number
    merged["userId"] = u.id
    merged["studentId"] = st.student_number
    merged["fullName"] = u.full_name or merged["fullName"]
    merged["email"] = u.email or merged["email"]
    merged["avatarInitials"] = u.avatar_initials or merged["avatarInitials"]
    merged["section"] = st.section or merged.get("section") or "Einstein"
    merged["adviser"] = merged.get("adviser") or st.adviser or "Assigned Class Adviser"
    merged["school"] = merged.get("school") or st.school or "University of Nueva Caceres"

    # Guard required collection/object fields against null or incomplete stored payloads
    if not isinstance(merged.get("academics"), list) or len(merged["academics"]) == 0:
        merged["academics"] = defaults["academics"]
    if not isinstance(merged.get("draft"), dict):
        merged["draft"] = defaults["draft"]
    if not isinstance(merged.get("counselorNotes"), list):
        merged["counselorNotes"] = []
    if not isinstance(merged.get("history"), list):
        merged["history"] = []
    if not isinstance(merged.get("notifications"), list):
        merged["notifications"] = []

    return merged


@router.get("/state")
def get_workspace_state(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db_users = db.query(User).order_by(User.created_at.desc()).all()
    students_by_user_id: Dict[str, Student] = {
        st.user_id: st for st in db.query(Student).all()
    }
    all_users = [
        _serialize_db_user(u, students_by_user_id.get(u.id)) for u in db_users
    ]

    raw_students = _read_list_bucket(db, BUCKET_KEY_MAP["students"])
    by_user_id = {s.get("userId"): s for s in raw_students if isinstance(s, dict)}
    by_student_id = {s.get("studentId"): s for s in raw_students if isinstance(s, dict)}

    hydrated_students: List[Dict[str, Any]] = []
    dirty_students = False
    for u in db_users:
        if u.role != "student":
            continue
        st = students_by_user_id.get(u.id)
        if st is None:
            continue
        existing = by_user_id.get(u.id) or by_student_id.get(st.student_number)
        if existing:
            hydrated_students.append(_merge_student_record(u, st, existing))
        else:
            hydrated_students.append(_build_default_student_record(u, st))
            dirty_students = True

    if dirty_students:
        _write_bucket(db, BUCKET_KEY_MAP["students"], hydrated_students)

    aptitude_questions = _read_list_bucket(db, BUCKET_KEY_MAP["aptitude_questions"])
    interest_questions_raw = _read_bucket(db, BUCKET_KEY_MAP["interest_questions"], None)
    interest_questions = (
        list(interest_questions_raw) if isinstance(interest_questions_raw, list) else None
    )
    schedules = _read_list_bucket(db, BUCKET_KEY_MAP["schedules"])
    activity_logs = _read_list_bucket(db, BUCKET_KEY_MAP["activity_logs"])
    settings_raw = _read_bucket(db, BUCKET_KEY_MAP["settings"], None)
    settings = settings_raw if isinstance(settings_raw, dict) else None

    if current_user.role == "student":
        own_users = [u for u in all_users if u["id"] == current_user.id]
        own_students = [s for s in hydrated_students if s.get("userId") == current_user.id]
        own_student_id = own_students[0]["studentId"] if own_students else None
        own_section = own_students[0]["section"] if own_students else None
        own_schedules = [
            ev
            for ev in schedules
            if isinstance(ev, dict)
            and (
                (ev.get("targetMode") == "section" and ev.get("targetSection") in ("ALL", own_section))
                or (own_student_id and own_student_id in (ev.get("targetStudentIds") or []))
            )
        ]
        return {
            "users": own_users,
            "students": own_students,
            "aptitudeQuestions": aptitude_questions,
            "interestQuestions": interest_questions,
            "schedules": own_schedules,
            "activityLogs": [],
            "settings": settings,
        }

    return {
        "users": all_users,
        "students": hydrated_students,
        "aptitudeQuestions": aptitude_questions,
        "interestQuestions": interest_questions,
        "schedules": schedules,
        "activityLogs": activity_logs,
        "settings": settings,
    }


@router.put("/sync/{bucket}")
def sync_workspace_bucket(
    bucket: str,
    payload: Any = Body(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if bucket not in BUCKET_KEY_MAP:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unknown workspace bucket.")

    if bucket in ("aptitude_questions", "interest_questions", "schedules"):
        if current_user.role not in ("admin", "counselor"):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions.")
        _write_bucket(db, BUCKET_KEY_MAP[bucket], payload)
        return {"ok": True, "bucket": bucket}

    if bucket == "settings":
        if current_user.role != "admin":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required.")
        _write_bucket(db, BUCKET_KEY_MAP[bucket], payload)
        return {"ok": True, "bucket": bucket}

    if bucket == "activity_logs":
        logs = payload if isinstance(payload, list) else []
        existing = _read_list_bucket(db, BUCKET_KEY_MAP["activity_logs"])
        if current_user.role == "student":
            existing_ids = {item.get("id") for item in existing if isinstance(item, dict)}
            new_entries = [item for item in logs if isinstance(item, dict) and item.get("id") not in existing_ids]
            merged = (new_entries + existing)[:250]
            _write_bucket(db, BUCKET_KEY_MAP["activity_logs"], merged)
        else:
            _write_bucket(db, BUCKET_KEY_MAP["activity_logs"], logs[:250])
        return {"ok": True, "bucket": bucket}

    if not isinstance(payload, list):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Students payload must be a list.")

    if current_user.role == "student":
        existing_all = _read_list_bucket(db, BUCKET_KEY_MAP["students"])
        own_incoming = next(
            (s for s in payload if isinstance(s, dict) and s.get("userId") == current_user.id),
            None,
        )
        if own_incoming is None:
            return {"ok": True, "bucket": bucket}
        replaced = False
        next_all: List[Dict[str, Any]] = []
        for s in existing_all:
            if isinstance(s, dict) and (
                s.get("userId") == current_user.id
                or s.get("studentId") == own_incoming.get("studentId")
            ):
                next_all.append(own_incoming)
                replaced = True
            else:
                next_all.append(s)
        if not replaced:
            next_all.insert(0, own_incoming)
        _write_bucket(db, BUCKET_KEY_MAP["students"], next_all)
        return {"ok": True, "bucket": bucket}

    _write_bucket(db, BUCKET_KEY_MAP["students"], payload)
    return {"ok": True, "bucket": bucket}


@router.post("/reset")
def reset_workspace(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    """
    Atomically reset non-admin workspace accounts, student records, and synced buckets.
    Deletes dependent child rows in strict FK order inside a single transaction so
    SQLAlchemy never emits `UPDATE students SET user_id = NULL` against the NOT NULL constraint.
    """
    try:
        target_user_ids = [
            row[0]
            for row in db.query(User.id)
            .filter(User.id != current_user.id, User.role != "admin")
            .all()
        ]

        if target_user_ids:
            target_student_ids = [
                row[0]
                for row in db.query(Student.id)
                .filter(Student.user_id.in_(target_user_ids))
                .all()
            ]

            # Clear nullable FK references pointing to users being removed
            db.query(Student).filter(
                Student.assigned_counselor_id.in_(target_user_ids)
            ).update({Student.assigned_counselor_id: None}, synchronize_session=False)
            db.query(Recommendation).filter(
                Recommendation.reviewed_by_counselor_id.in_(target_user_ids)
            ).update({Recommendation.reviewed_by_counselor_id: None}, synchronize_session=False)
            db.query(AuditLog).filter(
                AuditLog.actor_user_id.in_(target_user_ids)
            ).update({AuditLog.actor_user_id: None}, synchronize_session=False)
            db.query(QuestionImportBatch).filter(
                QuestionImportBatch.uploaded_by_user_id.in_(target_user_ids)
            ).update({QuestionImportBatch.uploaded_by_user_id: None}, synchronize_session=False)

            # Delete reports, notifications, notes, recommendations, attempts, and student profiles in FK order
            report_filters = [RecommendationReport.released_by_counselor_id.in_(target_user_ids)]
            if target_student_ids:
                report_filters.append(RecommendationReport.student_id.in_(target_student_ids))
            target_report_ids = [
                row[0]
                for row in db.query(RecommendationReport.id)
                .filter(
                    report_filters[0]
                    if len(report_filters) == 1
                    else (report_filters[0] | report_filters[1])
                )
                .all()
            ]
            if target_report_ids:
                db.query(Notification).filter(
                    Notification.report_id.in_(target_report_ids)
                ).update({Notification.report_id: None}, synchronize_session=False)
                db.query(RecommendationReport).filter(
                    RecommendationReport.id.in_(target_report_ids)
                ).delete(synchronize_session=False)

            db.query(Notification).filter(
                Notification.user_id.in_(target_user_ids)
            ).delete(synchronize_session=False)

            if target_student_ids:
                db.query(CounselingNote).filter(
                    CounselingNote.student_id.in_(target_student_ids)
                    | CounselingNote.counselor_id.in_(target_user_ids)
                ).delete(synchronize_session=False)

                target_rec_ids = [
                    row[0]
                    for row in db.query(Recommendation.id)
                    .filter(Recommendation.student_id.in_(target_student_ids))
                    .all()
                ]
                if target_rec_ids:
                    db.query(RecommendationStrandScore).filter(
                        RecommendationStrandScore.recommendation_id.in_(target_rec_ids)
                    ).delete(synchronize_session=False)
                    db.query(ShapExplanation).filter(
                        ShapExplanation.recommendation_id.in_(target_rec_ids)
                    ).delete(synchronize_session=False)
                    db.query(Recommendation).filter(
                        Recommendation.id.in_(target_rec_ids)
                    ).delete(synchronize_session=False)

                target_apt_attempt_ids = [
                    row[0]
                    for row in db.query(AptitudeAttempt.id)
                    .filter(AptitudeAttempt.student_id.in_(target_student_ids))
                    .all()
                ]
                if target_apt_attempt_ids:
                    db.query(AptitudeResponse).filter(
                        AptitudeResponse.attempt_id.in_(target_apt_attempt_ids)
                    ).delete(synchronize_session=False)
                    db.query(AptitudeAttempt).filter(
                        AptitudeAttempt.id.in_(target_apt_attempt_ids)
                    ).delete(synchronize_session=False)

                target_int_attempt_ids = [
                    row[0]
                    for row in db.query(InterestAttempt.id)
                    .filter(InterestAttempt.student_id.in_(target_student_ids))
                    .all()
                ]
                if target_int_attempt_ids:
                    db.query(InterestResponse).filter(
                        InterestResponse.attempt_id.in_(target_int_attempt_ids)
                    ).delete(synchronize_session=False)
                    db.query(InterestAttempt).filter(
                        InterestAttempt.id.in_(target_int_attempt_ids)
                    ).delete(synchronize_session=False)

                db.query(AcademicRecord).filter(
                    AcademicRecord.student_id.in_(target_student_ids)
                ).delete(synchronize_session=False)
                db.query(PathwayPreference).filter(
                    PathwayPreference.student_id.in_(target_student_ids)
                ).delete(synchronize_session=False)
                db.query(PhysicalAthleticProfile).filter(
                    PhysicalAthleticProfile.student_id.in_(target_student_ids)
                ).delete(synchronize_session=False)

                db.query(Student).filter(
                    Student.id.in_(target_student_ids)
                ).delete(synchronize_session=False)
            else:
                db.query(CounselingNote).filter(
                    CounselingNote.counselor_id.in_(target_user_ids)
                ).delete(synchronize_session=False)

            db.query(RefreshToken).filter(
                RefreshToken.user_id.in_(target_user_ids)
            ).delete(synchronize_session=False)

            db.query(User).filter(
                User.id.in_(target_user_ids)
            ).delete(synchronize_session=False)

        # Clear workspace sync buckets in the exact same atomic transaction
        _write_bucket(db, BUCKET_KEY_MAP["students"], [], commit=False)
        _write_bucket(db, BUCKET_KEY_MAP["aptitude_questions"], [], commit=False)
        _write_bucket(db, BUCKET_KEY_MAP["schedules"], [], commit=False)
        _write_bucket(db, BUCKET_KEY_MAP["activity_logs"], [], commit=False)

        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Workspace reset failed and all changes were rolled back.",
        ) from exc

    return {"ok": True}
