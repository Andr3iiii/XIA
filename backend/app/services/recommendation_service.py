"""
Recommendation Ranking & Orchestration Service.

Uses the validated Phase 4 scikit-learn RandomForestClassifier + shap.TreeExplainer
when an approved artifact is present in `backend/ml_artifacts/random_forest.joblib`.

Honesty & Governance Fallback:
When no approved production Random Forest artifact exists yet, clearly labels outputs as
`simulated_demo_rule` (Prototype Fallback — Demo Rule Baseline) and NEVER claims they
are trained Random Forest probabilities or actual SHAP attributions.
Never silently blends demo rules with Random Forest probabilities.
"""

from typing import Any, Dict, List, Tuple

from sqlalchemy.orm import Session

from app.core.permissions import CANONICAL_TO_STRAND_CODE
from app.ml.explain import explain_all_classes
from app.ml.feature_schema import FEATURE_SPEC_BY_KEY, format_feature_value
from app.ml.model_loader import load_model_bundle
from app.ml.predict import predict_ranked_strands
from app.models.recommendation import (
    Recommendation,
    RecommendationStrandScore,
    ShapExplanation,
)
from app.models.student import Student
from app.services.feature_preparation_service import prepare_student_features

RESPONSIBLE_ML_DISCLAIMER = (
    "Model-estimated alignment scores reflect patterns relative to the training dataset—never a "
    "guarantee or percentage probability of future academic success. Final strand decisions should "
    "always be discussed with a Registered Guidance Counselor."
)

PROTOTYPE_DISCLAIMER = (
    "Prototype Recommendation — Demo Logic (Simulated explanation). No approved production "
    "Random Forest training artifact is loaded yet; actual Random Forest + SHAP outputs activate "
    "automatically once an approved model is trained and placed in backend/ml_artifacts/."
)

# Deterministic Phase 1 baseline rules (strictly used only when no approved RF artifact exists)
_DEMO_RULES: Dict[str, List[Tuple[str, float, float]]] = {
    "STEM": [
        ("grade_math", 0.20, 84.0),
        ("grade_science", 0.20, 84.0),
        ("apt_numerical", 0.17, 65.0),
        ("apt_logical", 0.10, 65.0),
        ("apt_scientific", 0.08, 65.0),
        ("int_science_research", 0.15, 60.0),
        ("int_tech_computing", 0.10, 60.0),
    ],
    "ABM": [
        ("grade_math", 0.20, 83.0),
        ("grade_tle", 0.18, 84.0),
        ("apt_analytical", 0.20, 65.0),
        ("apt_numerical", 0.14, 65.0),
        ("int_business_entrep", 0.28, 60.0),
    ],
    "HUMSS": [
        ("grade_english", 0.18, 84.0),
        ("grade_social_studies", 0.10, 84.0),
        ("grade_filipino", 0.08, 84.0),
        ("apt_verbal", 0.22, 65.0),
        ("int_comm_language", 0.22, 60.0),
        ("int_social_helping", 0.20, 60.0),
    ],
    "GAS": [
        ("academic_gwa", 0.34, 84.0),
        ("apt_verbal", 0.18, 65.0),
        ("apt_analytical", 0.18, 65.0),
        ("int_social_helping", 0.15, 60.0),
        ("int_comm_language", 0.15, 60.0),
    ],
    "TVL-ICT": [
        ("grade_ict", 0.14, 83.0),
        ("grade_tle", 0.10, 83.0),
        ("apt_technical", 0.26, 62.0),
        ("int_practical_handson", 0.26, 58.0),
        ("int_tech_computing", 0.24, 58.0),
    ],
    "Arts and Design": [
        ("int_creative_arts", 0.42, 58.0),
        ("int_comm_language", 0.20, 58.0),
        ("int_practical_handson", 0.18, 55.0),
        ("grade_english", 0.10, 82.0),
        ("apt_verbal", 0.10, 62.0),
    ],
    "Sports": [
        ("physical_engagement_score", 0.36, 55.0),
        ("int_practical_handson", 0.24, 58.0),
        ("int_social_helping", 0.22, 58.0),
        ("grade_science", 0.18, 82.0),
    ],
}


def _generate_prototype_demo_outputs(
    features: Dict[str, float],
) -> Tuple[List[Dict[str, Any]], Dict[str, Dict[str, Any]]]:
    ranked = []
    explanations: Dict[str, Dict[str, Any]] = {}

    for strand_name, rules in _DEMO_RULES.items():
        strand_code = CANONICAL_TO_STRAND_CODE[strand_name]
        weighted_score = 0.0
        factors = []
        for feat_key, weight, baseline in rules:
            val = float(features.get(feat_key, 0.0))
            weighted_score += val * weight
            delta = round(((val - baseline) * weight) / 100.0, 4)
            direction = "positive" if delta > 0.005 else "negative" if delta < -0.005 else "negligible"
            spec = FEATURE_SPEC_BY_KEY[feat_key]
            formatted = format_feature_value(feat_key, val)
            factors.append(
                {
                    "feature_key": feat_key,
                    "feature_name": spec.display_name,
                    "feature_value": formatted,
                    "numeric_value": round(val, 2),
                    "shap_value": delta,
                    "importance": round(abs(delta), 4),
                    "direction": direction,
                    "human_readable_explanation": (
                        f"[Simulated Demo Factor] {spec.display_name} ({formatted}) had a "
                        f"{direction} demo rule effect relative to the {strand_name} baseline."
                    ),
                }
            )

        factors.sort(key=lambda f: f["importance"], reverse=True)
        norm_score = round(max(0.15, min(0.97, weighted_score / 100.0)), 4)
        ranked.append(
            {
                "strand_code": strand_code,
                "strand_name": strand_name,
                "model_score": norm_score,
                "score_label": "Prototype Demo Alignment Score (Not Random Forest)",
            }
        )
        explanations[strand_code] = {
            "strand_code": strand_code,
            "strand_name": strand_name,
            "base_value": 0.1429,
            "output_space": "simulated_demo_rule",
            "explanation_source": "simulated_demo_rule",
            "factors": factors,
        }

    ranked.sort(key=lambda r: (-r["model_score"], r["strand_name"]))
    for idx, item in enumerate(ranked, start=1):
        item["rank"] = idx

    return ranked, explanations


def generate_recommendation_for_student(
    db: Session,
    student: Student,
    model_bundle_override=None,
) -> Recommendation:
    """
    Execute the full modular recommendation pipeline for a student and persist
    an immutable Recommendation snapshot + 7 StrandScores + ExplanationFactors.
    """
    features, meta = prepare_student_features(db, student)
    bundle = model_bundle_override if model_bundle_override is not None else load_model_bundle()

    if bundle is not None:
        ranked = predict_ranked_strands(bundle, features)
        explanations = explain_all_classes(bundle, features)
        model_version = bundle.model_version
        explanation_source = "shap_tree_explainer"
    else:
        ranked, explanations = _generate_prototype_demo_outputs(features)
        model_version = "prototype-demo-rule-v1.0"
        explanation_source = "simulated_demo_rule"

    top_item = ranked[0]
    rec = Recommendation(
        student_id=student.id,
        aptitude_attempt_id=meta["aptitude_attempt_id"],
        interest_attempt_id=meta["interest_attempt_id"],
        lifecycle_status="recommendation_generated",
        model_version=model_version,
        explanation_source=explanation_source,
        top_strand=top_item["strand_name"],
        academic_gwa=meta["academic_gwa"],
        academic_balance_std=meta["academic_balance_std"],
        feature_vector_snapshot=features,
    )
    db.add(rec)
    db.flush()

    for item in ranked:
        s_code = item["strand_code"]
        s_name = item["strand_name"]
        exp_payload = explanations.get(s_code, {})
        factors = exp_payload.get("factors", [])
        top_pos = [f["feature_name"] for f in factors if f["direction"] == "positive"][:2]
        if explanation_source == "shap_tree_explainer":
            summary = (
                f"Random Forest estimated {round(item['model_score'] * 100, 1)}% alignment for {s_name}, "
                f"positively influenced by {', '.join(top_pos)}."
                if top_pos
                else f"Random Forest estimated {round(item['model_score'] * 100, 1)}% alignment for {s_name} relative to baseline indicators."
            )
        else:
            summary = (
                f"Prototype demo rule ranked {s_name} using {', '.join(top_pos)} (awaiting approved Random Forest artifact)."
                if top_pos
                else f"Prototype demo rule scored {s_name} using baseline profile indicators."
            )

        db.add(
            RecommendationStrandScore(
                recommendation_id=rec.id,
                strand_code=s_code,
                strand_name=s_name,
                rank=item["rank"],
                model_score=item["model_score"],
                score_label=item["score_label"],
                base_value=float(exp_payload.get("base_value", 0.0)),
                summary_explanation=summary,
            )
        )

        for f in factors:
            db.add(
                ShapExplanation(
                    recommendation_id=rec.id,
                    strand_code=s_code,
                    feature_key=f["feature_key"],
                    feature_name=f["feature_name"],
                    feature_value=f["feature_value"],
                    numeric_value=float(f["numeric_value"]),
                    shap_value=float(f["shap_value"]),
                    importance=float(f["importance"]),
                    direction=f["direction"],
                    human_readable_explanation=f["human_readable_explanation"],
                )
            )

    db.commit()
    db.refresh(rec)
    return rec


def serialize_recommendation(db: Session, rec: Recommendation) -> Dict[str, Any]:
    scores = (
        db.query(RecommendationStrandScore)
        .filter(RecommendationStrandScore.recommendation_id == rec.id)
        .order_by(RecommendationStrandScore.rank.asc())
        .all()
    )
    all_factors = (
        db.query(ShapExplanation)
        .filter(ShapExplanation.recommendation_id == rec.id)
        .order_by(ShapExplanation.importance.desc())
        .all()
    )
    factors_by_strand: Dict[str, List[dict]] = {}
    for f in all_factors:
        factors_by_strand.setdefault(f.strand_code, []).append(
            {
                "feature_key": f.feature_key,
                "feature_name": f.feature_name,
                "feature_value": f.feature_value,
                "numeric_value": f.numeric_value,
                "shap_value": f.shap_value,
                "importance": f.importance,
                "direction": f.direction,
                "human_readable_explanation": f.human_readable_explanation,
            }
        )

    ranked_out = [
        {
            "strand_code": s.strand_code,
            "strand_name": s.strand_name,
            "rank": s.rank,
            "model_score": s.model_score,
            "score_label": s.score_label,
            "base_value": s.base_value,
            "summary_explanation": s.summary_explanation,
            "factors": factors_by_strand.get(s.strand_code, []),
        }
        for s in scores
    ]

    disclaimer = (
        RESPONSIBLE_ML_DISCLAIMER
        if rec.explanation_source == "shap_tree_explainer"
        else PROTOTYPE_DISCLAIMER
    )

    return {
        "id": rec.id,
        "student_id": rec.student_id,
        "lifecycle_status": rec.lifecycle_status,
        "model_version": rec.model_version,
        "explanation_source": rec.explanation_source,
        "top_strand": rec.top_strand,
        "academic_gwa": rec.academic_gwa,
        "academic_balance_std": rec.academic_balance_std,
        "top_three": ranked_out[:3],
        "ranked_strands": ranked_out,
        "disclaimer": disclaimer,
        "reviewed_by_counselor_id": rec.reviewed_by_counselor_id,
        "reviewed_at": rec.reviewed_at,
        "generated_at": rec.generated_at,
    }
