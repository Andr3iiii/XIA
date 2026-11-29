"""Recommendation Generation & Ranking Endpoints (Random Forest + Prototype Governance)."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_authorized_student, require_roles
from app.core.database import get_db
from app.ml.model_loader import get_model_status
from app.models.recommendation import Recommendation
from app.models.student import Student
from app.models.user import User
from app.schemas.recommendation import RecommendationOut
from app.services.recommendation_service import (
    generate_recommendation_for_student,
    serialize_recommendation,
)
from app.services.student_service import record_audit_log

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])


@router.get("/model-status")
def recommendation_model_status(
    current_user: User = Depends(require_roles("student", "counselor", "admin")),
):
    is_prod, details = get_model_status()
    return {"production_model_loaded": is_prod, **details}


@router.post("/generate/{student_id}", response_model=RecommendationOut)
def generate_student_recommendation(
    student_id: str,
    current_user: User = Depends(require_roles("student", "counselor", "admin")),
    db: Session = Depends(get_db),
):
    student = get_authorized_student(student_id, current_user, db)
    try:
        rec = generate_recommendation_for_student(db, student)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    record_audit_log(
        db,
        actor=current_user,
        category="ml",
        activity="Strand recommendation generated",
        details=f"Generated recommendation {rec.id} ({rec.top_strand}) using {rec.model_version} ({rec.explanation_source}).",
    )
    return serialize_recommendation(db, rec)


@router.get("/me/latest", response_model=RecommendationOut)
def get_my_latest_recommendation(
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")
    rec = (
        db.query(Recommendation)
        .filter(Recommendation.student_id == student.id)
        .order_by(Recommendation.generated_at.desc())
        .first()
    )
    if rec is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No recommendation generated yet.")
    return serialize_recommendation(db, rec)


@router.get("/students/{student_id}", response_model=List[RecommendationOut])
def list_student_recommendations(
    student_id: str,
    current_user: User = Depends(require_roles("student", "counselor", "admin")),
    db: Session = Depends(get_db),
):
    student = get_authorized_student(student_id, current_user, db)
    recs = (
        db.query(Recommendation)
        .filter(Recommendation.student_id == student.id)
        .order_by(Recommendation.generated_at.desc())
        .all()
    )
    return [serialize_recommendation(db, r) for r in recs]
