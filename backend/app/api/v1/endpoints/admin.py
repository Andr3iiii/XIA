"""Master Administrator User Management, Audit Logs & Settings Endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.core.database import get_db
from app.core.security import hash_password
from app.models.recommendation import SystemSetting
from app.models.student import Student
from app.models.user import AuditLog, User
from app.schemas.recommendation import AdminUserCreate, AdminUserPatch
from app.services.student_service import record_audit_log

router = APIRouter(prefix="/admin", tags=["Administration"])


def _initials(name: str) -> str:
    parts = name.strip().split()
    if len(parts) == 1:
        return parts[0][:2].upper()
    return f"{parts[0][0]}{parts[-1][0]}".upper()


@router.get("/users")
def list_users(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "is_active": u.is_active,
            "is_test_bot": u.is_test_bot,
            "created_at": u.created_at,
            "last_login_at": u.last_login_at,
        }
        for u in users
    ]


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

    user = User(
        username=uname,
        email=email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role=payload.role,
        avatar_initials=_initials(payload.full_name),
        is_active=True,
    )
    db.add(user)
    db.flush()

    if payload.role == "student":
        seq = db.query(Student).count() + 101
        db.add(
            Student(
                student_number=f"G10-2026-{seq:04d}",
                user_id=user.id,
                section=payload.section or "Einstein",
            )
        )

    db.commit()
    record_audit_log(
        db,
        actor=current_user,
        category="admin",
        activity="User account created",
        details=f"Created {payload.role} account '{uname}'.",
    )
    return {"id": user.id, "username": user.username, "role": user.role}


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
    if payload.email is not None:
        user.email = payload.email.strip().lower()
    if payload.is_active is not None:
        user.is_active = payload.is_active
    if payload.role is not None:
        user.role = payload.role
    db.commit()

    record_audit_log(
        db,
        actor=current_user,
        category="admin",
        activity="User account updated",
        details=f"Updated account '{user.username}' (active={user.is_active}, role={user.role}).",
    )
    return {"id": user.id, "username": user.username, "is_active": user.is_active, "role": user.role}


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
