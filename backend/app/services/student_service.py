"""Student Profile Serialization, Lifecycle Determination & Audit Logging Service."""

from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.models.assessment import AptitudeAttempt, InterestAttempt
from app.models.recommendation import Recommendation
from app.models.student import Student
from app.models.user import AuditLog, User
from app.services.academic_service import compute_academic_metrics


def record_audit_log(
    db: Session,
    actor: Optional[User],
    category: str,
    activity: str,
    details: str,
    status: str = "success",
) -> None:
    entry = AuditLog(
        actor_user_id=actor.id if actor else None,
        actor_name=actor.full_name if actor else "System",
        actor_role=actor.role if actor else "system",
        category=category,
        activity=activity,
        details=details,
        status=status,
    )
    db.add(entry)
    db.commit()


def compute_student_lifecycle_status(db: Session, student: Student) -> str:
    if not student.academic_records or len(student.academic_records) < 7:
        return "profile_pending"

    has_apt = (
        db.query(AptitudeAttempt)
        .filter(AptitudeAttempt.student_id == student.id, AptitudeAttempt.status == "submitted")
        .first()
        is not None
    )
    has_int = (
        db.query(InterestAttempt)
        .filter(InterestAttempt.student_id == student.id, InterestAttempt.status == "submitted")
        .first()
        is not None
    )
    if not (has_apt and has_int):
        return "assessment_pending"

    latest_rec = (
        db.query(Recommendation)
        .filter(Recommendation.student_id == student.id)
        .order_by(Recommendation.generated_at.desc())
        .first()
    )
    if latest_rec is None:
        return "assessment_completed"

    return latest_rec.lifecycle_status


def serialize_student_detail(db: Session, student: Student) -> Dict[str, Any]:
    gwa, balance_std, _ = compute_academic_metrics(student.academic_records)

    latest_apt = (
        db.query(AptitudeAttempt)
        .filter(AptitudeAttempt.student_id == student.id, AptitudeAttempt.status == "submitted")
        .order_by(AptitudeAttempt.submitted_at.desc())
        .first()
    )
    latest_int = (
        db.query(InterestAttempt)
        .filter(InterestAttempt.student_id == student.id, InterestAttempt.status == "submitted")
        .order_by(InterestAttempt.submitted_at.desc())
        .first()
    )
    latest_rec = (
        db.query(Recommendation)
        .filter(Recommendation.student_id == student.id)
        .order_by(Recommendation.generated_at.desc())
        .first()
    )

    pathway = student.pathway_preference
    athletic = student.physical_athletic_profile

    return {
        "id": student.id,
        "student_number": student.student_number,
        "user_id": student.user_id,
        "full_name": student.user.full_name if student.user else "",
        "email": student.user.email if student.user else "",
        "grade_level": student.grade_level,
        "section": student.section,
        "academic_year": student.academic_year,
        "school": student.school,
        "adviser": student.adviser,
        "contact_number": student.contact_number,
        "guardian_name": student.guardian_name,
        "guardian_contact": student.guardian_contact,
        "bio": student.bio,
        "is_test_bot": student.is_test_bot,
        "academic_gwa": gwa,
        "academic_balance_std": balance_std,
        "lifecycle_status": compute_student_lifecycle_status(db, student),
        "academics": [
            {
                "subject_code": a.subject_code,
                "subject_name": a.subject_name,
                "academic_year": a.academic_year,
                "q1": a.q1,
                "q2": a.q2,
                "q3": a.q3,
                "q4": a.q4,
                "final_grade": a.final_grade,
                "teacher": a.teacher,
                "remarks": a.remarks,
            }
            for a in student.academic_records
        ],
        "pathway_preference": (
            {
                "selected_pathway_ids": pathway.selected_pathway_ids,
                "primary_pathway_id": pathway.primary_pathway_id,
                "is_undecided": pathway.is_undecided,
                "personal_reflection": pathway.personal_reflection,
                "updated_at": pathway.updated_at.isoformat(),
                "note": "Counselor reference only — strictly excluded from Random Forest model inputs.",
            }
            if pathway
            else None
        ),
        "physical_athletic_profile": (
            {
                "athletic_participation_level": athletic.athletic_participation_level,
                "physical_engagement_score": athletic.physical_engagement_score,
                "pe_performance_grade": athletic.pe_performance_grade,
                "team_participation_score": athletic.team_participation_score,
                "updated_at": athletic.updated_at.isoformat(),
            }
            if athletic
            else None
        ),
        "aptitude_completed": latest_apt is not None,
        "interest_completed": latest_int is not None,
        "latest_aptitude_percentage": latest_apt.overall_percentage if latest_apt else None,
        "latest_top_strand": latest_rec.top_strand if latest_rec else None,
        "created_at": student.created_at,
    }
