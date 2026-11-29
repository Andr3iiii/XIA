"""Aptitude Scoring Service (6 canonical domains, immutable attempts)."""

from datetime import datetime, timezone
from typing import Dict, List, Tuple

from sqlalchemy.orm import Session

from app.core.permissions import CANONICAL_APTITUDE_DOMAINS
from app.models.assessment import AptitudeAttempt, AptitudeQuestion, AptitudeResponse


APTITUDE_DOMAIN_LABELS = {
    "numerical": "Numerical Reasoning",
    "logical": "Logical Reasoning",
    "verbal": "Verbal Reasoning",
    "analytical": "Analytical Reasoning",
    "scientific": "Scientific Reasoning",
    "technical": "Technical Aptitude",
}


def score_aptitude_answers(
    questions: List[AptitudeQuestion],
    answers: Dict[str, str],
) -> Tuple[int, int, float, Dict[str, dict], List[Tuple[AptitudeQuestion, str, bool]]]:
    """
    Compute percentage domain scores:
    Domain Score = round((Correct Answers / Total Valid Active Questions in Domain) * 100, 2)
    """
    active = [q for q in questions if q.is_active]
    totals: Dict[str, int] = {d: 0 for d in CANONICAL_APTITUDE_DOMAINS}
    corrects: Dict[str, int] = {d: 0 for d in CANONICAL_APTITUDE_DOMAINS}
    evaluated: List[Tuple[AptitudeQuestion, str, bool]] = []

    raw_score = 0
    for q in active:
        if q.domain in totals:
            totals[q.domain] += 1
        selected = (answers.get(q.id) or answers.get(q.question_code) or "").strip().upper()
        is_correct = selected == q.correct_option.strip().upper()
        if is_correct:
            raw_score += 1
            if q.domain in corrects:
                corrects[q.domain] += 1
        if selected in {"A", "B", "C", "D"}:
            evaluated.append((q, selected, is_correct))

    total_questions = len(active)
    overall_pct = round((raw_score / total_questions) * 100, 2) if total_questions > 0 else 0.0

    domain_scores: Dict[str, dict] = {}
    for d in CANONICAL_APTITUDE_DOMAINS:
        d_total = totals[d]
        d_correct = corrects[d]
        d_pct = round((d_correct / d_total) * 100, 2) if d_total > 0 else 0.0
        domain_scores[d] = {
            "domain": d,
            "label": APTITUDE_DOMAIN_LABELS[d],
            "correct": d_correct,
            "total": d_total,
            "percentage": d_pct,
        }

    return raw_score, total_questions, overall_pct, domain_scores, evaluated


def submit_aptitude_attempt(
    db: Session,
    student_id: str,
    answers: Dict[str, str],
    attempt_id: str | None = None,
) -> AptitudeAttempt:
    """Persist an immutable submitted aptitude attempt without overwriting prior attempts."""
    active_questions = (
        db.query(AptitudeQuestion).filter(AptitudeQuestion.is_active.is_(True)).all()
    )
    if not active_questions:
        raise ValueError("Cannot submit Aptitude Assessment: no active aptitude questions exist.")

    raw_score, total_q, overall_pct, domain_scores, evaluated = score_aptitude_answers(
        active_questions, answers
    )

    attempt = None
    if attempt_id:
        attempt = (
            db.query(AptitudeAttempt)
            .filter(
                AptitudeAttempt.id == attempt_id,
                AptitudeAttempt.student_id == student_id,
                AptitudeAttempt.status == "in_progress",
            )
            .first()
        )

    if attempt is None:
        prior_count = (
            db.query(AptitudeAttempt).filter(AptitudeAttempt.student_id == student_id).count()
        )
        attempt = AptitudeAttempt(
            student_id=student_id,
            attempt_number=prior_count + 1,
            status="submitted",
        )
        db.add(attempt)
        db.flush()
    else:
        db.query(AptitudeResponse).filter(AptitudeResponse.attempt_id == attempt.id).delete()

    attempt.status = "submitted"
    attempt.raw_score = raw_score
    attempt.total_questions = total_q
    attempt.overall_percentage = overall_pct
    attempt.domain_scores = domain_scores
    attempt.submitted_at = datetime.now(timezone.utc)

    for q, selected, is_correct in evaluated:
        db.add(
            AptitudeResponse(
                attempt_id=attempt.id,
                question_id=q.id,
                selected_option=selected,
                is_correct=is_correct,
            )
        )

    db.commit()
    db.refresh(attempt)
    return attempt
