"""SHAP Explainable AI Endpoints (`ExplanationFactor[]` contract)."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_authorized_student, require_roles
from app.core.database import get_db
from app.models.recommendation import Recommendation
from app.models.user import User
from app.services.explanation_service import get_explanation_payload

router = APIRouter(prefix="/explanations", tags=["SHAP Explanations"])


@router.get("/{recommendation_id}")
def get_recommendation_explanations(
    recommendation_id: str,
    current_user: User = Depends(require_roles("student", "counselor", "admin")),
    db: Session = Depends(get_db),
):
    rec = db.query(Recommendation).filter(Recommendation.id == recommendation_id).first()
    if rec is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found.")
    get_authorized_student(rec.student_id, current_user, db)
    return get_explanation_payload(db, recommendation_id)


@router.get("/{recommendation_id}/strand/{strand_code}")
def get_strand_explanation(
    recommendation_id: str,
    strand_code: str,
    current_user: User = Depends(require_roles("student", "counselor", "admin")),
    db: Session = Depends(get_db),
):
    rec = db.query(Recommendation).filter(Recommendation.id == recommendation_id).first()
    if rec is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found.")
    get_authorized_student(rec.student_id, current_user, db)
    try:
        return get_explanation_payload(db, recommendation_id, strand_code=strand_code)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
