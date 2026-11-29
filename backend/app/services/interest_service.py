"""Independent Career Interest Scoring Service (7 canonical domains + documented subscales)."""

from datetime import datetime, timezone
from typing import Dict, List, Tuple

from sqlalchemy.orm import Session

from app.core.permissions import CANONICAL_INTEREST_DOMAINS
from app.models.assessment import InterestAttempt, InterestQuestion, InterestResponse

INTEREST_DOMAIN_LABELS = {
    "science_research": "Science and Research",
    "technology_computing": "Technology and Computing",
    "business_entrepreneurship": "Business and Entrepreneurship",
    "social_helping": "Social and Helping",
    "communication_language": "Communication and Language",
    "creative_arts": "Creative Arts and Design",
    "practical_handson": "Practical and Hands-on",
}


def normalize_likert_mean(mean_likert: float) -> float:
    """Normalize 1..5 Likert mean to 0..100: ((mean - 1) / 4) * 100."""
    return round(((mean_likert - 1.0) / 4.0) * 100.0, 2)


def score_interest_responses(
    questions: List[InterestQuestion],
    responses: Dict[str, int],
) -> Tuple[Dict[str, dict], Dict[str, float], List[Tuple[InterestQuestion, int]]]:
    active = [q for q in questions if q.is_active]
    domain_buckets: Dict[str, List[int]] = {d: [] for d in CANONICAL_INTEREST_DOMAINS}
    subscale_buckets: Dict[str, List[int]] = {}
    valid_pairs: List[Tuple[InterestQuestion, int]] = []

    for q in active:
        raw_val = responses.get(q.id)
        if raw_val is None:
            raw_val = responses.get(q.question_code)
        if raw_val is None:
            continue
        val = int(raw_val)
        if val < 1 or val > 5:
            raise ValueError(f"Invalid Likert response {val} for item {q.question_code}; must be 1..5.")
        if q.domain in domain_buckets:
            domain_buckets[q.domain].append(val)
        if q.subscale:
            subscale_buckets.setdefault(q.subscale, []).append(val)
        valid_pairs.append((q, val))

    domain_scores: Dict[str, dict] = {}
    for d in CANONICAL_INTEREST_DOMAINS:
        vals = domain_buckets[d]
        mean_val = round(sum(vals) / len(vals), 2) if vals else 1.0
        norm_val = normalize_likert_mean(mean_val) if vals else 0.0
        domain_scores[d] = {
            "domain": d,
            "label": INTEREST_DOMAIN_LABELS[d],
            "mean_likert": mean_val,
            "normalized_score": norm_val,
            "item_count": len(vals),
        }

    subscale_scores: Dict[str, float] = {
        sub: normalize_likert_mean(sum(vals) / len(vals))
        for sub, vals in subscale_buckets.items()
        if vals
    }

    return domain_scores, subscale_scores, valid_pairs


def submit_interest_attempt(
    db: Session,
    student_id: str,
    responses: Dict[str, int],
    attempt_id: str | None = None,
) -> InterestAttempt:
    active_questions = (
        db.query(InterestQuestion).filter(InterestQuestion.is_active.is_(True)).all()
    )
    if not active_questions:
        raise ValueError("Cannot submit Career Interest Assessment: no active interest questions exist.")

    domain_scores, subscale_scores, valid_pairs = score_interest_responses(
        active_questions, responses
    )

    attempt = None
    if attempt_id:
        attempt = (
            db.query(InterestAttempt)
            .filter(
                InterestAttempt.id == attempt_id,
                InterestAttempt.student_id == student_id,
                InterestAttempt.status == "in_progress",
            )
            .first()
        )

    if attempt is None:
        prior_count = (
            db.query(InterestAttempt).filter(InterestAttempt.student_id == student_id).count()
        )
        attempt = InterestAttempt(
            student_id=student_id,
            attempt_number=prior_count + 1,
            status="submitted",
        )
        db.add(attempt)
        db.flush()
    else:
        db.query(InterestResponse).filter(InterestResponse.attempt_id == attempt.id).delete()

    attempt.status = "submitted"
    attempt.domain_scores = domain_scores
    attempt.subscale_scores = subscale_scores
    attempt.submitted_at = datetime.now(timezone.utc)

    for q, val in valid_pairs:
        db.add(
            InterestResponse(
                attempt_id=attempt.id,
                question_id=q.id,
                likert_value=val,
            )
        )

    db.commit()
    db.refresh(attempt)
    return attempt
