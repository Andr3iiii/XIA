"""Guidance Counselor Notes & Mandatory Recommendation Review Approval Endpoints."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_authorized_student, require_roles
from app.core.database import get_db
from app.models.recommendation import CounselingNote, Recommendation
from app.models.user import User
from app.schemas.recommendation import CounselingNoteCreate, CounselingNoteOut
from app.services.report_service import approve_recommendation_review
from app.services.student_service import record_audit_log

router = APIRouter(prefix="/counselors", tags=["Counseling & Review"])


@router.get("/students/{student_id}/notes", response_model=List[CounselingNoteOut])
def get_student_counseling_notes(
    student_id: str,
    current_user: User = Depends(require_roles("student", "counselor", "admin")),
    db: Session = Depends(get_db),
):
    student = get_authorized_student(student_id, current_user, db)
    query = db.query(CounselingNote).filter(CounselingNote.student_id == student.id)
    if current_user.role == "student":
        query = query.filter(CounselingNote.visible_to_student.is_(True))
    return query.order_by(CounselingNote.created_at.desc()).all()


@router.post(
    "/students/{student_id}/notes",
    response_model=CounselingNoteOut,
    status_code=status.HTTP_201_CREATED,
)
def add_counseling_note(
    student_id: str,
    payload: CounselingNoteCreate,
    current_user: User = Depends(require_roles("counselor")),
    db: Session = Depends(get_db),
):
    student = get_authorized_student(student_id, current_user, db)
    note = CounselingNote(
        student_id=student.id,
        counselor_id=current_user.id,
        counselor_name=current_user.full_name,
        consultation_status=payload.consultation_status,
        summary=payload.summary,
        discussed_strands=payload.discussed_strands,
        follow_up_date=payload.follow_up_date,
        visible_to_student=payload.visible_to_student,
    )
    db.add(note)
    db.commit()
    db.refresh(note)

    record_audit_log(
        db,
        actor=current_user,
        category="counseling",
        activity="Counseling note recorded",
        details=f"Recorded consultation note ({payload.consultation_status}) for {student.student_number}.",
    )
    return note


@router.post("/recommendations/{recommendation_id}/approve")
def approve_recommendation(
    recommendation_id: str,
    current_user: User = Depends(require_roles("counselor")),
    db: Session = Depends(get_db),
):
    rec = db.query(Recommendation).filter(Recommendation.id == recommendation_id).first()
    if rec is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found.")
    get_authorized_student(rec.student_id, current_user, db)
    updated = approve_recommendation_review(db, rec, current_user)
    return {
        "recommendation_id": updated.id,
        "lifecycle_status": updated.lifecycle_status,
        "reviewed_by_counselor_id": updated.reviewed_by_counselor_id,
        "reviewed_at": updated.reviewed_at,
    }
