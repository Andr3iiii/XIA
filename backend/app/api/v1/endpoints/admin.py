"""Master Administrator User Management, Audit Logs & Settings Endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.core.database import get_db
from app.core.security import hash_password
from app.models.recommendation import SystemSetting
from app.models.student import Student
from app.models.user import AuditLog, User
from app.schemas.recommendation import (
    AdminBulkImportRequest,
    AdminBulkImportResponse,
    AdminBulkImportSkippedItem,
    AdminUserCreate,
    AdminUserPatch,
)
from app.services.student_service import record_audit_log

router = APIRouter(prefix="/admin", tags=["Administration"])


def _initials(name: str) -> str:
    parts = name.strip().split()
    if not parts:
        return "ST"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return f"{parts[0][0]}{parts[-1][0]}".upper()


def _clean_section(raw_section: str | None) -> str:
    cleaned = (raw_section or "").strip()
    if cleaned.lower().startswith("grade 10 -"):
        cleaned = cleaned[len("grade 10 -"):].strip()
    elif cleaned.lower().startswith("grade 10-"):
        cleaned = cleaned[len("grade 10-"):].strip()
    elif cleaned.lower().startswith("grade 10 "):
        cleaned = cleaned[len("grade 10 "):].strip()
    return cleaned or "Einstein"


def _serialize_user(db: Session, u: User) -> dict:
    st = db.query(Student).filter(Student.user_id == u.id).first() if u.role == "student" else None
    section = st.section if st else None
    title_or_section = (
        f"Grade 10 - {section}"
        if u.role == "student" and section
        else ("Master Administrator" if u.role == "admin" else "Guidance Counselor")
    )
    return {
        "id": u.id,
        "username": u.username,
        "email": u.email,
        "full_name": u.full_name,
        "role": u.role,
        "is_active": u.is_active,
        "is_test_bot": u.is_test_bot,
        "avatar_initials": u.avatar_initials,
        "student_number": st.student_number if st else None,
        "section": section,
        "title_or_section": title_or_section,
        "created_at": u.created_at,
        "last_login_at": u.last_login_at,
    }


@router.get("/users")
def list_users(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [_serialize_user(db, u) for u in users]


@router.post("/users", status_code=status.HTTP_201_CREATED)
def create_user(
    payload: AdminUserCreate,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    uname = payload.username.strip().lower()
    email = payload.email.strip().lower()
    if db.query(User).filter((User.username == uname) | (User.email == email)).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username or email already exists.")

    requested_student_num = (payload.student_number or "").strip() if payload.role == "student" else ""
    if payload.role == "student" and requested_student_num:
        if db.query(Student).filter(Student.student_number == requested_student_num).first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Student ID number already exists.",
            )

    user = User(
        username=uname,
        email=email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role=payload.role,
        avatar_initials=_initials(payload.full_name),
        is_active=payload.is_active,
    )
    db.add(user)
    db.flush()

    if payload.role == "student":
        if requested_student_num:
            student_num = requested_student_num
        else:
            seq = db.query(Student).count() + 101
            student_num = f"G10-2026-{seq:04d}"
            while db.query(Student).filter(Student.student_number == student_num).first():
                seq += 1
                student_num = f"G10-2026-{seq:04d}"
        db.add(
            Student(
                student_number=student_num,
                user_id=user.id,
                section=_clean_section(payload.section),
            )
        )

    db.commit()
    db.refresh(user)
    record_audit_log(
        db,
        actor=current_user,
        category="admin",
        activity="User account created",
        details=f"Created {payload.role} account '{uname}'.",
    )
    return _serialize_user(db, user)


@router.post("/users/bulk-import", status_code=status.HTTP_201_CREATED, response_model=AdminBulkImportResponse)
def bulk_import_users(
    payload: AdminBulkImportRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    """
    Bulk create student/staff accounts from uploaded CSV or Excel directories.
    Defaults username to the user's email and initial password to their ID number (Argon2id hashed).
    """
    existing_usernames = {row[0].lower() for row in db.query(User.username).all() if row[0]}
    existing_emails = {row[0].lower() for row in db.query(User.email).all() if row[0]}
    existing_student_nums = {
        row[0].lower() for row in db.query(Student.student_number).all() if row[0]
    }

    created_pairs: list[tuple[User, Student | None]] = []
    skipped: list[AdminBulkImportSkippedItem] = []

    try:
        for idx, item in enumerate(payload.users, start=1):
            row_num = item.row_number if item.row_number is not None else idx + 1
            full_name = item.full_name.strip()
            email = item.email.strip().lower()
            username = (item.username or email).strip().lower()
            id_number = item.student_number.strip()
            raw_password = (item.password or id_number).strip()

            if len(full_name) < 2:
                skipped.append(
                    AdminBulkImportSkippedItem(
                        row_number=row_num,
                        email=email,
                        student_number=id_number,
                        reason="Full name must be at least 2 characters.",
                    )
                )
                continue

            if "@" not in email or "." not in email.split("@")[-1]:
                skipped.append(
                    AdminBulkImportSkippedItem(
                        row_number=row_num,
                        email=email,
                        student_number=id_number,
                        reason="Invalid email address.",
                    )
                )
                continue

            if len(username) < 3 or len(username) > 80:
                skipped.append(
                    AdminBulkImportSkippedItem(
                        row_number=row_num,
                        email=email,
                        student_number=id_number,
                        reason="Username (email) must be between 3 and 80 characters.",
                    )
                )
                continue

            if len(raw_password) < 4:
                skipped.append(
                    AdminBulkImportSkippedItem(
                        row_number=row_num,
                        email=email,
                        student_number=id_number,
                        reason="ID number (initial password) must be at least 4 characters.",
                    )
                )
                continue

            if username in existing_usernames or email in existing_emails:
                skipped.append(
                    AdminBulkImportSkippedItem(
                        row_number=row_num,
                        email=email,
                        student_number=id_number,
                        reason="Email or username already exists.",
                    )
                )
                continue

            if item.role == "student" and id_number.lower() in existing_student_nums:
                skipped.append(
                    AdminBulkImportSkippedItem(
                        row_number=row_num,
                        email=email,
                        student_number=id_number,
                        reason="Student ID number already exists.",
                    )
                )
                continue

            user = User(
                username=username,
                email=email,
                full_name=full_name,
                password_hash=hash_password(raw_password),
                role=item.role,
                avatar_initials=_initials(full_name),
                is_active=item.is_active,
            )
            db.add(user)
            db.flush()

            student_row: Student | None = None
            if item.role == "student":
                student_row = Student(
                    student_number=id_number,
                    user_id=user.id,
                    section=_clean_section(item.section),
                )
                db.add(student_row)
                existing_student_nums.add(id_number.lower())

            existing_usernames.add(username)
            existing_emails.add(email)
            created_pairs.append((user, student_row))

        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Bulk user import failed and all changes were rolled back.",
        ) from exc

    created_users_out: list[dict] = []
    for user, student_row in created_pairs:
        section = student_row.section if student_row else None
        title_or_section = (
            f"Grade 10 - {section}"
            if user.role == "student" and section
            else ("Master Administrator" if user.role == "admin" else "Guidance Counselor")
        )
        created_users_out.append(
            {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "full_name": user.full_name,
                "role": user.role,
                "is_active": user.is_active,
                "is_test_bot": user.is_test_bot,
                "avatar_initials": user.avatar_initials,
                "student_number": student_row.student_number if student_row else None,
                "section": section,
                "title_or_section": title_or_section,
                "created_at": user.created_at,
                "last_login_at": user.last_login_at,
            }
        )

    record_audit_log(
        db,
        actor=current_user,
        category="admin",
        activity="Bulk student directory imported",
        details=f"Imported {len(created_users_out)} user account(s), skipped {len(skipped)} row(s).",
    )

    return AdminBulkImportResponse(
        created_count=len(created_users_out),
        skipped_count=len(skipped),
        created_users=created_users_out,
        skipped=skipped,
    )


@router.patch("/users/{user_id}")
def patch_user(
    user_id: str,
    payload: AdminUserPatch,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if user.id == current_user.id and payload.is_active is False:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot deactivate their own active account.",
        )

    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
        user.avatar_initials = _initials(user.full_name)
    if payload.username is not None:
        new_uname = payload.username.strip().lower()
        conflict = db.query(User).filter(User.username == new_uname, User.id != user.id).first()
        if conflict:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username already exists.")
        user.username = new_uname
    if payload.email is not None:
        new_email = payload.email.strip().lower()
        conflict = db.query(User).filter(User.email == new_email, User.id != user.id).first()
        if conflict:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already exists.")
        user.email = new_email
    if payload.password is not None and payload.password.strip():
        user.password_hash = hash_password(payload.password)
    if payload.is_active is not None:
        user.is_active = payload.is_active
    if payload.role is not None:
        user.role = payload.role

    if user.role == "student":
        st = db.query(Student).filter(Student.user_id == user.id).first()
        if st is None:
            seq = db.query(Student).count() + 101
            student_num = f"G10-2026-{seq:04d}"
            while db.query(Student).filter(Student.student_number == student_num).first():
                seq += 1
                student_num = f"G10-2026-{seq:04d}"
            db.add(
                Student(
                    student_number=student_num,
                    user_id=user.id,
                    section=(payload.section or "Einstein").strip(),
                )
            )
        elif payload.section is not None:
            st.section = payload.section.strip()

    db.commit()
    db.refresh(user)

    record_audit_log(
        db,
        actor=current_user,
        category="admin",
        activity="User account updated",
        details=f"Updated account '{user.username}' (active={user.is_active}, role={user.role}).",
    )
    return _serialize_user(db, user)


@router.get("/audit-logs")
def get_audit_logs(
    limit: int = 100,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(AuditLog)
        .order_by(AuditLog.timestamp.desc())
        .limit(min(limit, 500))
        .all()
    )
    return [
        {
            "id": r.id,
            "timestamp": r.timestamp,
            "actor_name": r.actor_name,
            "actor_role": r.actor_role,
            "category": r.category,
            "activity": r.activity,
            "details": r.details,
            "status": r.status,
        }
        for r in rows
    ]


@router.get("/settings")
def get_settings_map(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return {row.key: row.value for row in db.query(SystemSetting).all()}


@router.patch("/settings/{key}")
def upsert_setting(
    key: str,
    value: dict,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    row = db.query(SystemSetting).filter(SystemSetting.key == key).first()
    if row is None:
        row = SystemSetting(key=key, value=value)
        db.add(row)
    else:
        row.value = value
    db.commit()
    record_audit_log(
        db,
        actor=current_user,
        category="admin",
        activity="System setting updated",
        details=f"Updated setting key '{key}'.",
    )
    return {"key": row.key, "value": row.value}
