"""
Student Feature Preparation Service.

Assembles the exact 23-feature dictionary defined in `backend/app/ml/feature_schema.py`
from validated academic, aptitude, career interest, and physical/athletic records.

CRITICAL ANTI-LEAKAGE ENFORCEMENT:
Pathway preferences, student identity fields, demographics, and counseling notes
are NEVER read or included in the returned feature vector.
"""

from typing import Any, Dict, Tuple

from sqlalchemy.orm import Session

from app.ml.feature_schema import assert_no_leakage_columns, validate_feature_dict
from app.models.assessment import AptitudeAttempt, InterestAttempt
from app.models.student import Student
from app.services.academic_service import compute_academic_metrics
from app.services.athletic_service import extract_athletic_features


def prepare_student_features(
    db: Session,
    student: Student,
) -> Tuple[Dict[str, float], Dict[str, Any]]:
    """
    Return `(validated_feature_vector, metadata)` for a student.
    Raises ValueError if required records (7 academic grades, submitted aptitude,
    submitted career interest) are incomplete.
    """
    if not student.academic_records or len(student.academic_records) < 7:
        raise ValueError("Profile incomplete: all 7 official Grade 10 subject grades are required.")

    latest_apt = (
        db.query(AptitudeAttempt)
        .filter(AptitudeAttempt.student_id == student.id, AptitudeAttempt.status == "submitted")
        .order_by(AptitudeAttempt.submitted_at.desc())
        .first()
    )
    if latest_apt is None:
        raise ValueError("Assessment incomplete: Aptitude Assessment must be submitted first.")

    latest_int = (
        db.query(InterestAttempt)
        .filter(InterestAttempt.student_id == student.id, InterestAttempt.status == "submitted")
        .order_by(InterestAttempt.submitted_at.desc())
        .first()
    )
    if latest_int is None:
        raise ValueError("Assessment incomplete: Career Interest Assessment must be submitted first.")

    gwa, balance_std, grade_map = compute_academic_metrics(student.academic_records)
    athletic = extract_athletic_features(student.physical_athletic_profile)

    apt_scores = latest_apt.domain_scores or {}
    int_scores = latest_int.domain_scores or {}

    raw_features: Dict[str, float] = {
        "grade_math": grade_map.get("math", gwa),
        "grade_science": grade_map.get("science", gwa),
        "grade_english": grade_map.get("english", gwa),
        "grade_ict": grade_map.get("ict", gwa),
        "grade_filipino": grade_map.get("filipino", gwa),
        "grade_social_studies": grade_map.get("social_studies", gwa),
        "grade_tle": grade_map.get("tle_business", gwa),
        "academic_gwa": gwa,
        "apt_numerical": float(apt_scores.get("numerical", {}).get("percentage", 0.0)),
        "apt_logical": float(apt_scores.get("logical", {}).get("percentage", 0.0)),
        "apt_verbal": float(apt_scores.get("verbal", {}).get("percentage", 0.0)),
        "apt_analytical": float(apt_scores.get("analytical", {}).get("percentage", 0.0)),
        "apt_scientific": float(apt_scores.get("scientific", {}).get("percentage", 0.0)),
        "apt_technical": float(apt_scores.get("technical", {}).get("percentage", 0.0)),
        "int_science_research": float(int_scores.get("science_research", {}).get("normalized_score", 0.0)),
        "int_tech_computing": float(int_scores.get("technology_computing", {}).get("normalized_score", 0.0)),
        "int_business_entrep": float(int_scores.get("business_entrepreneurship", {}).get("normalized_score", 0.0)),
        "int_social_helping": float(int_scores.get("social_helping", {}).get("normalized_score", 0.0)),
        "int_comm_language": float(int_scores.get("communication_language", {}).get("normalized_score", 0.0)),
        "int_creative_arts": float(int_scores.get("creative_arts", {}).get("normalized_score", 0.0)),
        "int_practical_handson": float(int_scores.get("practical_handson", {}).get("normalized_score", 0.0)),
        "athletic_participation_level": athletic["athletic_participation_level"],
        "physical_engagement_score": athletic["physical_engagement_score"],
    }

    assert_no_leakage_columns(raw_features.keys())
    validated = validate_feature_dict(raw_features)

    meta = {
        "aptitude_attempt_id": latest_apt.id,
        "interest_attempt_id": latest_int.id,
        "academic_gwa": gwa,
        "academic_balance_std": balance_std,
    }
    return validated, meta
