"""Phase 3 Tests: Scoring Accuracy, GWA vs. Dispersion Separation, Psychometrics & CSV Import."""

import numpy as np

from app.models.student import AcademicRecord
from app.services.academic_service import compute_academic_metrics
from app.services.analytics_service import (
    compute_cronbach_alpha,
    compute_item_analysis,
    compute_norm_referenced_scores,
)
from app.services.interest_service import normalize_likert_mean
from app.services.question_bank_service import parse_and_import_aptitude_file


def test_academic_achievement_vs_balance_separation():
    # Uniformly LOW grades (76 across all 7 subjects) have std=0 but low GWA=76
    low_uniform = [
        AcademicRecord(
            student_id="s1",
            subject_code=c,
            subject_name=c,
            q1=76,
            q2=76,
            q3=76,
            q4=76,
            final_grade=76.0,
        )
        for c in ["math", "science", "english", "ict", "filipino", "social_studies", "tle_business"]
    ]
    gwa, std_dev, _ = compute_academic_metrics(low_uniform)
    assert gwa == 76.0
    assert std_dev == 0.0  # Dispersion is tracked separately from GWA


def test_interest_likert_normalization():
    assert normalize_likert_mean(1.0) == 0.0
    assert normalize_likert_mean(3.0) == 50.0
    assert normalize_likert_mean(5.0) == 100.0


def test_psychometric_cronbach_alpha_item_analysis_and_norms():
    # 6 respondents x 4 correlated binary items
    matrix = np.array(
        [
            [1, 1, 1, 1],
            [1, 1, 1, 0],
            [1, 1, 0, 0],
            [1, 0, 0, 0],
            [0, 0, 0, 0],
            [1, 1, 1, 1],
        ],
        dtype=float,
    )
    alpha = compute_cronbach_alpha(matrix)
    assert alpha is not None and 0.7 < alpha <= 1.0

    items = compute_item_analysis(["q1", "q2", "q3", "q4"], matrix)
    assert len(items) == 4
    assert 0.0 <= items[0]["difficulty_p"] <= 1.0
    assert items[1]["discrimination_rpb"] is not None

    norm = compute_norm_referenced_scores(88.0, [72.0, 78.0, 82.0, 88.0, 94.0], "SY 2025-2026 Cohort")
    assert norm["cohort_size"] == 5
    assert norm["percentile_rank"] == 70.0
    assert norm["z_score"] > 0


def test_csv_bulk_import_validation_and_duplicate_rejection(db_session):
    csv_bytes = (
        "Question ID,Aptitude Domain,Question Prompt,Choice A,Choice B,Choice C,Choice D,Correct Answer,Difficulty\n"
        "Q-101,Numerical Reasoning,What is 15% of 200?,20,25,30,35,C,easy\n"
        "Q-102,Numerical Reasoning,What is 15% of 200?,20,25,30,35,C,easy\n"
        "Q-103,InvalidDomain,Bad domain row prompt?,A,B,C,D,A,easy\n"
        "Q-104,Logical Reasoning,All A are B. X is A. Therefore?,X is B,X is C,B is C,None,A,medium\n"
    ).encode("utf-8")

    result = parse_and_import_aptitude_file(
        db=db_session,
        filename="aptitude_100.csv",
        content=csv_bytes,
        mode="replace",
        uploaded_by_user_id=None,
        dry_run=False,
    )
    assert result["total_rows"] == 4
    assert result["imported_rows"] == 2
    assert result["rejected_rows"] == 2
    assert any("Duplicate" in e["message"] for e in result["errors"])
    assert any("Invalid aptitude domain" in e["message"] for e in result["errors"])
