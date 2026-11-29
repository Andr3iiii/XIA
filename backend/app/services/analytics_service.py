"""
Phase 3 Psychometric & Assessment Analytics Service.

Computes:
- Descriptive statistics (Mean, SD, Min, Max)
- Reliability analysis (Cronbach's alpha)
- Item analysis (Item Difficulty p, Point-Biserial Item Discrimination r_pb)
- Norm-referenced interpretation (Percentile Ranks & Z-scores for a defined reference cohort)

Strictly separates psychometric analytics from Machine Learning model evaluation
and excludes functional QA tester bots (`is_test_bot=True`) from institutional analytics by default.
"""

import math
from typing import Any, Dict, List, Optional

import numpy as np
from sqlalchemy.orm import Session

from app.core.permissions import CANONICAL_APTITUDE_DOMAINS, CANONICAL_INTEREST_DOMAINS
from app.models.assessment import AptitudeAttempt, AptitudeQuestion, AptitudeResponse, InterestAttempt
from app.models.student import Student


def compute_descriptive_stats(values: List[float]) -> Dict[str, Optional[float]]:
    if not values:
        return {"n": 0, "mean": None, "sd": None, "min": None, "max": None}
    arr = np.asarray(values, dtype=float)
    sd = float(np.std(arr, ddof=1)) if len(arr) > 1 else 0.0
    return {
        "n": int(len(arr)),
        "mean": round(float(np.mean(arr)), 2),
        "sd": round(sd, 2),
        "min": round(float(np.min(arr)), 2),
        "max": round(float(np.max(arr)), 2),
    }


def compute_cronbach_alpha(item_matrix: np.ndarray) -> Optional[float]:
    """
    Compute Cronbach's alpha for an (n_respondents, k_items) numeric response matrix.
    Returns None when fewer than 2 items or 2 respondents exist or total variance is zero.
    """
    if item_matrix.ndim != 2:
        return None
    n_resp, k_items = item_matrix.shape
    if n_resp < 2 or k_items < 2:
        return None

    item_variances = np.var(item_matrix, axis=0, ddof=1)
    total_scores = np.sum(item_matrix, axis=1)
    total_variance = float(np.var(total_scores, ddof=1))
    if total_variance <= 0.0:
        return None

    alpha = (k_items / (k_items - 1.0)) * (1.0 - float(np.sum(item_variances)) / total_variance)
    return round(float(alpha), 4)


def compute_item_analysis(
    question_ids: List[str],
    item_matrix: np.ndarray,
) -> List[Dict[str, Any]]:
    """
    Compute Item Difficulty (p = proportion correct) and Corrected Point-Biserial
    Item Discrimination (r_pb = Pearson correlation between item score and rest-of-test score).
    """
    if item_matrix.ndim != 2 or item_matrix.shape[0] == 0:
        return []

    n_resp, k_items = item_matrix.shape
    total_scores = np.sum(item_matrix, axis=1)
    results = []

    for j in range(k_items):
        col = item_matrix[:, j]
        difficulty_p = float(np.mean(col))
        rest_scores = total_scores - col

        if n_resp >= 3 and np.std(col) > 0 and np.std(rest_scores) > 0:
            corr = float(np.corrcoef(col, rest_scores)[0, 1])
            discrimination = round(corr, 4) if not math.isnan(corr) else None
        else:
            discrimination = None

        results.append(
            {
                "question_id": question_ids[j],
                "n_responses": int(n_resp),
                "difficulty_p": round(difficulty_p, 4),
                "discrimination_rpb": discrimination,
            }
        )
    return results


def compute_norm_referenced_scores(
    student_score: float,
    cohort_scores: List[float],
    reference_population_label: str,
) -> Dict[str, Any]:
    """Compute Percentile Rank and Z-score strictly relative to an explicitly defined cohort."""
    if len(cohort_scores) < 2:
        return {
            "reference_population": reference_population_label,
            "cohort_size": len(cohort_scores),
            "percentile_rank": None,
            "z_score": None,
            "note": "Insufficient defined reference population size (requires >= 2 records).",
        }
    arr = np.asarray(cohort_scores, dtype=float)
    mean = float(np.mean(arr))
    sd = float(np.std(arr, ddof=1))
    below = float(np.sum(arr < student_score))
    equal = float(np.sum(arr == student_score))
    percentile = round(((below + 0.5 * equal) / len(arr)) * 100.0, 1)
    z_score = round((student_score - mean) / sd, 2) if sd > 0 else 0.0
    return {
        "reference_population": reference_population_label,
        "cohort_size": int(len(arr)),
        "cohort_mean": round(mean, 2),
        "cohort_sd": round(sd, 2),
        "percentile_rank": percentile,
        "z_score": z_score,
    }


def compute_cohort_psychometrics(
    db: Session,
    include_test_bots: bool = False,
    reference_population_label: str = "Active Institutional Grade 10 Cohort",
) -> Dict[str, Any]:
    """Aggregate live descriptive, reliability, and item-analysis metrics from PostgreSQL."""
    student_query = db.query(Student)
    if not include_test_bots:
        student_query = student_query.filter(Student.is_test_bot.is_(False))
    students = student_query.all()
    student_ids = [s.id for s in students]

    if not student_ids:
        return {
            "reference_population": reference_population_label,
            "includes_test_bots": include_test_bots,
            "cohort_size": 0,
            "aptitude_overall": compute_descriptive_stats([]),
            "aptitude_domains": {},
            "interest_domains": {},
            "reliability_cronbach_alpha": None,
            "item_analysis": [],
            "disclaimer": "Psychometric metrics reflect only the explicitly defined cohort above and are not national norms.",
        }

    # Latest submitted attempt per student
    apt_attempts: List[AptitudeAttempt] = []
    for sid in student_ids:
        latest = (
            db.query(AptitudeAttempt)
            .filter(AptitudeAttempt.student_id == sid, AptitudeAttempt.status == "submitted")
            .order_by(AptitudeAttempt.submitted_at.desc())
            .first()
        )
        if latest:
            apt_attempts.append(latest)

    int_attempts: List[InterestAttempt] = []
    for sid in student_ids:
        latest = (
            db.query(InterestAttempt)
            .filter(InterestAttempt.student_id == sid, InterestAttempt.status == "submitted")
            .order_by(InterestAttempt.submitted_at.desc())
            .first()
        )
        if latest:
            int_attempts.append(latest)

    overall_scores = [a.overall_percentage for a in apt_attempts]
    apt_domain_stats = {}
    for d in CANONICAL_APTITUDE_DOMAINS:
        vals = [
            float(a.domain_scores[d]["percentage"])
            for a in apt_attempts
            if a.domain_scores and d in a.domain_scores
        ]
        apt_domain_stats[d] = compute_descriptive_stats(vals)

    int_domain_stats = {}
    for d in CANONICAL_INTEREST_DOMAINS:
        vals = [
            float(a.domain_scores[d]["normalized_score"])
            for a in int_attempts
            if a.domain_scores and d in a.domain_scores
        ]
        int_domain_stats[d] = compute_descriptive_stats(vals)

    # Build item-response matrix for Cronbach's alpha and item difficulty/discrimination
    active_questions = (
        db.query(AptitudeQuestion)
        .filter(AptitudeQuestion.is_active.is_(True))
        .order_by(AptitudeQuestion.question_code.asc())
        .all()
    )
    alpha = None
    item_stats: List[Dict[str, Any]] = []

    if apt_attempts and active_questions:
        q_ids = [q.id for q in active_questions]
        q_index = {qid: idx for idx, qid in enumerate(q_ids)}
        matrix = np.zeros((len(apt_attempts), len(q_ids)), dtype=float)
        attempt_ids = [a.id for a in apt_attempts]
        resp_rows = (
            db.query(AptitudeResponse)
            .filter(AptitudeResponse.attempt_id.in_(attempt_ids))
            .all()
        )
        attempt_index = {aid: idx for idx, aid in enumerate(attempt_ids)}
        for r in resp_rows:
            if r.attempt_id in attempt_index and r.question_id in q_index:
                matrix[attempt_index[r.attempt_id], q_index[r.question_id]] = 1.0 if r.is_correct else 0.0

        alpha = compute_cronbach_alpha(matrix)
        item_stats = compute_item_analysis(q_ids, matrix)

    return {
        "reference_population": reference_population_label,
        "includes_test_bots": include_test_bots,
        "cohort_size": len(students),
        "completed_aptitude_count": len(apt_attempts),
        "completed_interest_count": len(int_attempts),
        "aptitude_overall": compute_descriptive_stats(overall_scores),
        "aptitude_domains": apt_domain_stats,
        "interest_domains": int_domain_stats,
        "reliability_cronbach_alpha": alpha,
        "item_analysis": item_stats,
        "disclaimer": (
            "Psychometric analytics reflect only the explicitly defined cohort above and are strictly "
            "distinct from Random Forest machine-learning classification metrics."
        ),
    }
