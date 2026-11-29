"""Official Strand Recommendation Report Release & CSV Export Endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_authorized_student, require_roles
from app.core.database import get_db
from app.models.recommendation import Recommendation, RecommendationReport
from app.models.student import Student
from app.models.user import User
from app.schemas.recommendation import (
    BulkReportReleaseRequest,
    BulkReportReleaseResponse,
    ReportReleaseRequest,
)
from app.services.report_service import (
    bulk_release_official_reports,
    export_cohort_recommendations_csv,
    release_official_report,
)

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/me/latest")
def get_my_latest_released_report(
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")
    report = (
        db.query(RecommendationReport)
        .filter(RecommendationReport.student_id == student.id)
        .order_by(RecommendationReport.released_at.desc())
        .first()
    )
    if report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No counselor-approved report has been released yet.",
        )
    return {
        "id": report.id,
        "student_id": report.student_id,
        "recommendation_id": report.recommendation_id,
        "released_by_name": report.released_by_name,
        "counselor_message": report.counselor_message,
        "released_at": report.released_at,
        "report": report.report_payload,
    }


@router.post("/{recommendation_id}/release")
def release_single_report(
    recommendation_id: str,
    payload: ReportReleaseRequest,
    current_user: User = Depends(require_roles("counselor")),
    db: Session = Depends(get_db),
):
    rec = db.query(Recommendation).filter(Recommendation.id == recommendation_id).first()
    if rec is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Recommendation not found.")
    get_authorized_student(rec.student_id, current_user, db)
    try:
        report = release_official_report(db, rec, current_user, payload.counselor_message)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return {
        "report_id": report.id,
        "recommendation_id": report.recommendation_id,
        "lifecycle_status": "report_released",
        "released_at": report.released_at,
    }


@router.post("/bulk-release", response_model=BulkReportReleaseResponse)
def release_bulk_reports(
    payload: BulkReportReleaseRequest,
    current_user: User = Depends(require_roles("counselor")),
    db: Session = Depends(get_db),
):
    return bulk_release_official_reports(
        db=db,
        student_ids=payload.student_ids,
        counselor=current_user,
        counselor_message=payload.counselor_message,
    )


@router.get("/export/csv")
def export_recommendations_csv(
    current_user: User = Depends(require_roles("counselor")),
    db: Session = Depends(get_db),
):
    students = (
        db.query(Student)
        .filter(
            (Student.assigned_counselor_id == current_user.id)
            | (Student.assigned_counselor_id.is_(None))
        )
        .order_by(Student.student_number.asc())
        .all()
    )
    csv_body = export_cohort_recommendations_csv(db, students)
    return Response(
        content=csv_body,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="strandpath_cohort_recommendations.csv"'},
    )
