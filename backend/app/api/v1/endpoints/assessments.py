"""Independent Aptitude & Career Interest Assessment Endpoints (Immutable Retake History)."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.core.database import get_db
from app.models.assessment import (
    AptitudeAttempt,
    AptitudeQuestion,
    AptitudeResponse,
    InterestAttempt,
    InterestQuestion,
    InterestResponse,
)
from app.models.student import Student
from app.models.user import User
from app.schemas.assessment import (
    AptitudeAttemptOut,
    AptitudeDraftUpdate,
    AptitudeQuestionOut,
    AptitudeSubmitRequest,
    InterestAttemptOut,
    InterestDraftUpdate,
    InterestQuestionOut,
    InterestSubmitRequest,
)
from app.services.aptitude_service import submit_aptitude_attempt
from app.services.interest_service import submit_interest_attempt
from app.services.student_service import record_audit_log

router = APIRouter(prefix="/assessments", tags=["Assessments"])


def _own_student(db: Session, user: User) -> Student:
    student = db.query(Student).filter(Student.user_id == user.id).first()
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")
    return student


# ── INDEPENDENT APTITUDE ASSESSMENT ──────────────────────────────────────────

@router.get("/aptitude/active", response_model=List[AptitudeQuestionOut])
def get_active_aptitude_questions(
    current_user: User = Depends(require_roles("student", "counselor", "admin")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(AptitudeQuestion)
        .filter(AptitudeQuestion.is_active.is_(True))
        .order_by(AptitudeQuestion.question_code.asc())
        .all()
    )
    include_key = current_user.role == "admin"
    return [
        AptitudeQuestionOut(
            id=q.id,
            question_code=q.question_code,
            domain=q.domain,
            prompt=q.prompt,
            option_a=q.option_a,
            option_b=q.option_b,
            option_c=q.option_c,
            option_d=q.option_d,
            difficulty=q.difficulty,
            is_active=q.is_active,
            correct_option=q.correct_option if include_key else None,
        )
        for q in rows
    ]


@router.post("/aptitude/attempts", response_model=AptitudeAttemptOut)
def start_aptitude_attempt(
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _own_student(db, current_user)
    prior_count = db.query(AptitudeAttempt).filter(AptitudeAttempt.student_id == student.id).count()
    attempt = AptitudeAttempt(
        student_id=student.id,
        attempt_number=prior_count + 1,
        status="in_progress",
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return attempt


@router.patch("/aptitude/attempts/{attempt_id}", response_model=AptitudeAttemptOut)
def save_aptitude_draft(
    attempt_id: str,
    payload: AptitudeDraftUpdate,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _own_student(db, current_user)
    attempt = (
        db.query(AptitudeAttempt)
        .filter(
            AptitudeAttempt.id == attempt_id,
            AptitudeAttempt.student_id == student.id,
            AptitudeAttempt.status == "in_progress",
        )
        .first()
    )
    if attempt is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active draft attempt not found.")

    attempt.current_index = payload.current_index
    db.query(AptitudeResponse).filter(AptitudeResponse.attempt_id == attempt.id).delete()
    for qid, opt in payload.answers.items():
        db.add(
            AptitudeResponse(
                attempt_id=attempt.id,
                question_id=qid,
                selected_option=opt,
                is_correct=False,
            )
        )
    db.commit()
    db.refresh(attempt)
    return attempt


@router.post("/aptitude/attempts/{attempt_id}/submit", response_model=AptitudeAttemptOut)
def submit_aptitude_by_attempt(
    attempt_id: str,
    payload: AptitudeSubmitRequest,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _own_student(db, current_user)
    try:
        attempt = submit_aptitude_attempt(db, student.id, payload.answers, attempt_id=attempt_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    record_audit_log(
        db,
        actor=current_user,
        category="assessment",
        activity="Aptitude Assessment submitted",
        details=f"Attempt #{attempt.attempt_number}: {attempt.raw_score}/{attempt.total_questions} ({attempt.overall_percentage}%).",
    )
    return attempt


@router.post("/aptitude/submit", response_model=AptitudeAttemptOut)
def submit_aptitude_direct(
    payload: AptitudeSubmitRequest,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _own_student(db, current_user)
    try:
        attempt = submit_aptitude_attempt(db, student.id, payload.answers)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    record_audit_log(
        db,
        actor=current_user,
        category="assessment",
        activity="Aptitude Assessment submitted",
        details=f"Attempt #{attempt.attempt_number}: {attempt.raw_score}/{attempt.total_questions} ({attempt.overall_percentage}%).",
    )
    return attempt


@router.get("/aptitude/history", response_model=List[AptitudeAttemptOut])
def get_aptitude_history(
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _own_student(db, current_user)
    return (
        db.query(AptitudeAttempt)
        .filter(AptitudeAttempt.student_id == student.id)
        .order_by(AptitudeAttempt.attempt_number.desc())
        .all()
    )


# ── INDEPENDENT CAREER INTEREST ASSESSMENT ───────────────────────────────────

@router.get("/interest/active", response_model=List[InterestQuestionOut])
def get_active_interest_questions(
    current_user: User = Depends(require_roles("student", "counselor", "admin")),
    db: Session = Depends(get_db),
):
    return (
        db.query(InterestQuestion)
        .filter(InterestQuestion.is_active.is_(True))
        .order_by(InterestQuestion.question_code.asc())
        .all()
    )


@router.post("/interest/attempts", response_model=InterestAttemptOut)
def start_interest_attempt(
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _own_student(db, current_user)
    prior_count = db.query(InterestAttempt).filter(InterestAttempt.student_id == student.id).count()
    attempt = InterestAttempt(
        student_id=student.id,
        attempt_number=prior_count + 1,
        status="in_progress",
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return attempt


@router.patch("/interest/attempts/{attempt_id}", response_model=InterestAttemptOut)
def save_interest_draft(
    attempt_id: str,
    payload: InterestDraftUpdate,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _own_student(db, current_user)
    attempt = (
        db.query(InterestAttempt)
        .filter(
            InterestAttempt.id == attempt_id,
            InterestAttempt.student_id == student.id,
            InterestAttempt.status == "in_progress",
        )
        .first()
    )
    if attempt is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active draft attempt not found.")

    attempt.current_page = payload.current_page
    db.query(InterestResponse).filter(InterestResponse.attempt_id == attempt.id).delete()
    for qid, val in payload.responses.items():
        db.add(InterestResponse(attempt_id=attempt.id, question_id=qid, likert_value=int(val)))
    db.commit()
    db.refresh(attempt)
    return attempt


@router.post("/interest/attempts/{attempt_id}/submit", response_model=InterestAttemptOut)
def submit_interest_by_attempt(
    attempt_id: str,
    payload: InterestSubmitRequest,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _own_student(db, current_user)
    try:
        attempt = submit_interest_attempt(db, student.id, payload.responses, attempt_id=attempt_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    record_audit_log(
        db,
        actor=current_user,
        category="assessment",
        activity="Career Interest Assessment submitted",
        details=f"Independent Career Interest attempt #{attempt.attempt_number} submitted.",
    )
    return attempt


@router.post("/interest/submit", response_model=InterestAttemptOut)
def submit_interest_direct(
    payload: InterestSubmitRequest,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _own_student(db, current_user)
    try:
        attempt = submit_interest_attempt(db, student.id, payload.responses)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    record_audit_log(
        db,
        actor=current_user,
        category="assessment",
        activity="Career Interest Assessment submitted",
        details=f"Independent Career Interest attempt #{attempt.attempt_number} submitted.",
    )
    return attempt


@router.get("/interest/history", response_model=List[InterestAttemptOut])
def get_interest_history(
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _own_student(db, current_user)
    return (
        db.query(InterestAttempt)
        .filter(InterestAttempt.student_id == student.id)
        .order_by(InterestAttempt.attempt_number.desc())
        .all()
    )
