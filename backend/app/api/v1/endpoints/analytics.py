"""Cohort & Phase 3 Psychometric Analytics Endpoints (Strictly Separate from ML Metrics)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.core.database import get_db
from app.models.recommendation import Recommendation
from app.models.student import Student
from app.models.user import User
from app.services.analytics_service import compute_cohort_psychometrics

router = APIRouter(prefix="/analytics", tags=["Analytics & Psychometrics"])


@router.get("/psychometrics")
def get_psychometric_analytics(
    include_test_bots: bool = False,
    current_user: User = Depends(require_roles("counselor", "admin")),
    db: Session = Depends(get_db),
):
    return compute_cohort_psychometrics(db, include_test_bots=include_test_bots)


@router.get("/recommendations/distribution")
def get_recommendation_distribution(
    include_test_bots: bool = False,
    current_user: User = Depends(require_roles("counselor", "admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Student)
    if not include_test_bots:
        query = query.filter(Student.is_test_bot.is_(False))
    students = query.all()

    counts: dict[str, int] = {}
    for s in students:
        latest = (
            db.query(Recommendation)
            .filter(Recommendation.student_id == s.id)
            .order_by(Recommendation.generated_at.desc())
            .first()
        )
        if latest:
            counts[latest.top_strand] = counts.get(latest.top_strand, 0) + 1

    return {
        "cohort_size": len(students),
        "includes_test_bots": include_test_bots,
        "strand_distribution": counts,
    }
