"""Unified Authentication Endpoints (No Manual Role Selection)."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
import jwt
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_token_for_storage,
    verify_password,
)
from app.models.student import Student
from app.models.user import RefreshToken, User
from app.schemas.auth import LoginRequest, RefreshRequest, TokenResponse, UserSummary
from app.services.student_service import record_audit_log

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _to_user_summary(db: Session, user: User) -> UserSummary:
    student_number = None
    if user.role == "student":
        st = db.query(Student).filter(Student.user_id == user.id).first()
        student_number = st.student_number if st else None
    return UserSummary(
        id=user.id,
        username=user.username,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        is_active=user.is_active,
        is_test_bot=user.is_test_bot,
        avatar_initials=user.avatar_initials,
        student_number=student_number,
        last_login_at=user.last_login_at,
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    ident = payload.identifier.strip().lower()
    user = (
        db.query(User)
        .filter((User.username == ident) | (User.email == ident))
        .first()
    )
    if user is None or not verify_password(payload.password, user.password_hash):
        record_audit_log(
            db,
            actor=user,
            category="auth",
            activity="Failed login attempt",
            details=f"Invalid credentials for identifier '{ident}'.",
            status="warning",
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username/email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Contact your Master Administrator.",
        )

    access_token = create_access_token(subject=user.id, role=user.role)
    refresh_token, expires_at = create_refresh_token(subject=user.id, role=user.role)

    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token_for_storage(refresh_token),
            expires_at=expires_at,
        )
    )
    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    record_audit_log(
        db,
        actor=user,
        category="auth",
        activity="User signed in",
        details=f"Unified login succeeded (detected role: {user.role}).",
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=_to_user_summary(db, user),
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh_session(payload: RefreshRequest, db: Session = Depends(get_db)):
    try:
        decoded = decode_token(payload.refresh_token)
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        ) from exc

    if decoded.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type.")

    token_hash = hash_token_for_storage(payload.refresh_token)
    stored = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == token_hash, RefreshToken.revoked.is_(False))
        .first()
    )
    if stored is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token revoked.")

    user = db.query(User).filter(User.id == stored.user_id, User.is_active.is_(True)).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User inactive.")

    stored.revoked = True
    new_access = create_access_token(subject=user.id, role=user.role)
    new_refresh, expires_at = create_refresh_token(subject=user.id, role=user.role)
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token_for_storage(new_refresh),
            expires_at=expires_at,
        )
    )
    db.commit()

    return TokenResponse(
        access_token=new_access,
        refresh_token=new_refresh,
        user=_to_user_summary(db, user),
    )


@router.post("/logout")
def logout(
    payload: RefreshRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload and payload.refresh_token:
        t_hash = hash_token_for_storage(payload.refresh_token)
        stored = db.query(RefreshToken).filter(RefreshToken.token_hash == t_hash).first()
        if stored:
            stored.revoked = True
            db.commit()
    record_audit_log(
        db,
        actor=current_user,
        category="auth",
        activity="User signed out",
        details="Session terminated cleanly.",
    )
    return {"message": "Signed out successfully."}


@router.get("/me", response_model=UserSummary)
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _to_user_summary(db, current_user)
