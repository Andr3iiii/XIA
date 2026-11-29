"""
Recommendation Report Release & Lifecycle Governance Service.

Enforces:
- Mandatory Counselor Review gate prior to official report release
- Strict bulk-release exclusions (incomplete profiles, incomplete assessments,
  missing recommendations, unreviewed recommendations)
- Student notification creation & CSV export formula-injection sanitization
"""

import csv
from datetime import datetime, timezone
import io
from typing import Any, Dict, List, Optional

from fastapi.encoders import jsonable_encoder
from sqlalchemy.orm import Session

from app.models.recommendation import (
    Notification,
    Recommendation,
    RecommendationReport,
)
from app.models.student import Student
from app.models.user import User
from app.services.recommendation_service import serialize_recommendation
from app.services.student_service import record_audit_log


def approve_recommendation_review(
    db: Session,
    recommendation: Recommendation,
    counselor: User,
) -> Recommendation:
    """Transition a generated recommendation into `counselor_review` approved status."""
    recommendation.reviewed_by_counselor_id = counselor.id
    recommendation.reviewed_at = datetime.now(timezone.utc)
    if recommendation.lifecycle_status != "report_released":
        recommendation.lifecycle_status = "counselor_review"
    db.commit()
    db.refresh(recommendation)

    record_audit_log(
        db,
        actor=counselor,
        category="counseling",
        activity="Counselor approved recommendation review",
        details=f"Approved recommendation {recommendation.id} for student {recommendation.student_id}.",
    )
    return recommendation


def release_official_report(
    db: Session,
    recommendation: Recommendation,
    counselor: User,
    counselor_message: Optional[str] = None,
) -> RecommendationReport:
    """Release an official report ONLY after passing Counselor Review."""
    if recommendation.reviewed_by_counselor_id is None or recommendation.reviewed_at is None:
        raise ValueError(
            "Counselor Review is required before releasing an Official Strand Recommendation Report."
        )

    student = db.query(Student).filter(Student.id == recommendation.student_id).first()
    if student is None:
        raise ValueError("Associated student profile not found.")

    serialized = jsonable_encoder(serialize_recommendation(db, recommendation))
    top = serialized["top_three"][0]
    message = (counselor_message or "").strip() or (
        "Your Registered Guidance Counselor has reviewed your Grade 10 assessment profile "
        "and released your Official Senior High School Strand Recommendation Report."
    )

    report = RecommendationReport(
        student_id=student.id,
        recommendation_id=recommendation.id,
        released_by_counselor_id=counselor.id,
        released_by_name=counselor.full_name,
        counselor_message=message,
        report_payload=serialized,
    )
    db.add(report)
    db.flush()

    recommendation.lifecycle_status = "report_released"

    db.add(
        Notification(
            user_id=student.user_id,
            report_id=report.id,
            title="Official SHS Strand Recommendation Report",
            body=f"Your counselor released your recommended strand report (Top alignment: {top['strand_name']}).",
            payload={
                "report_id": report.id,
                "recommendation_id": recommendation.id,
                "top_strand": top["strand_name"],
                "top_three": serialized["top_three"],
                "counselor_message": message,
                "sent_by": counselor.full_name,
                "disclaimer": serialized["disclaimer"],
            },
            is_read=False,
        )
    )
    db.commit()
    db.refresh(report)

    record_audit_log(
        db,
        actor=counselor,
        category="counseling",
        activity="Released official strand recommendation report",
        details=f"Released report {report.id} ({top['strand_name']}) to student {student.student_number}.",
    )
    return report


def bulk_release_official_reports(
    db: Session,
    student_ids: List[str],
    counselor: User,
    counselor_message: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Bulk report release strictly excluding:
    - Missing / incomplete profiles (<7 official subject grades)
    - Incomplete assessments / missing generated recommendation
    - Unreviewed recommendations (not yet approved in Counselor Review)
    """
    released_ids: List[str] = []
    excluded: List[Dict[str, str]] = []

    for sid in student_ids:
        student = (
            db.query(Student)
            .filter((Student.id == sid) | (Student.student_number == sid))
            .first()
        )
        if student is None:
            excluded.append({"student_id": sid, "reason": "Student record not found."})
            continue
        if not student.academic_records or len(student.academic_records) < 7:
            excluded.append({"student_id": student.student_number, "reason": "Profile Pending: incomplete official grades."})
            continue

        latest_rec = (
            db.query(Recommendation)
            .filter(Recommendation.student_id == student.id)
            .order_by(Recommendation.generated_at.desc())
            .first()
        )
        if latest_rec is None:
            excluded.append({"student_id": student.student_number, "reason": "Assessment Pending / Recommendation not generated."})
            continue

        if latest_rec.reviewed_by_counselor_id is None or latest_rec.reviewed_at is None:
            excluded.append({"student_id": student.student_number, "reason": "Excluded: Recommendation has not passed Counselor Review."})
            continue

        release_official_report(db, latest_rec, counselor, counselor_message)
        released_ids.append(student.student_number)

    return {
        "released_count": len(released_ids),
        "released_student_ids": released_ids,
        "excluded": excluded,
    }


def _escape_csv_cell(val: Any) -> str:
    text = str(val if val is not None else "")
    if text and text[0] in ("=", "+", "-", "@"):
        return f"'{text}"
    return text


def export_cohort_recommendations_csv(db: Session, students: List[Student]) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Student Number",
            "Full Name",
            "Section",
            "Lifecycle Status",
            "GWA",
            "Top Recommended Strand",
            "Model Version",
            "Explanation Source",
        ]
    )
    for s in students:
        latest_rec = (
            db.query(Recommendation)
            .filter(Recommendation.student_id == s.id)
            .order_by(Recommendation.generated_at.desc())
            .first()
        )
        writer.writerow(
            [
                _escape_csv_cell(s.student_number),
                _escape_csv_cell(s.user.full_name if s.user else ""),
                _escape_csv_cell(s.section),
                _escape_csv_cell(latest_rec.lifecycle_status if latest_rec else "assessment_pending"),
                _escape_csv_cell(latest_rec.academic_gwa if latest_rec else ""),
                _escape_csv_cell(latest_rec.top_strand if latest_rec else ""),
                _escape_csv_cell(latest_rec.model_version if latest_rec else ""),
                _escape_csv_cell(latest_rec.explanation_source if latest_rec else ""),
            ]
        )
    return output.getvalue()
