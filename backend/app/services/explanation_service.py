"""SHAP Explanation Query Service."""

from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.core.permissions import CANONICAL_TO_STRAND_CODE
from app.models.recommendation import Recommendation, RecommendationStrandScore, ShapExplanation


def get_explanation_payload(
    db: Session,
    recommendation_id: str,
    strand_code: Optional[str] = None,
) -> Dict[str, Any]:
    rec = db.query(Recommendation).filter(Recommendation.id == recommendation_id).first()
    if rec is None:
        raise ValueError("Recommendation not found.")

    score_query = db.query(RecommendationStrandScore).filter(
        RecommendationStrandScore.recommendation_id == rec.id
    )
    if strand_code:
        normalized_code = CANONICAL_TO_STRAND_CODE.get(strand_code, strand_code)
        score_query = score_query.filter(RecommendationStrandScore.strand_code == normalized_code)
    scores = score_query.order_by(RecommendationStrandScore.rank.asc()).all()

    if not scores:
        raise ValueError("No strand explanation found for requested strand.")

    results = []
    for s in scores:
        factors = (
            db.query(ShapExplanation)
            .filter(
                ShapExplanation.recommendation_id == rec.id,
                ShapExplanation.strand_code == s.strand_code,
            )
            .order_by(ShapExplanation.importance.desc())
            .all()
        )
        results.append(
            {
                "student_id": rec.student_id,
                "recommendation_id": rec.id,
                "model_version": rec.model_version,
                "explanation_source": rec.explanation_source,
                "strand_code": s.strand_code,
                "strand_name": s.strand_name,
                "rank": s.rank,
                "model_score": s.model_score,
                "score_label": s.score_label,
                "base_value": s.base_value,
                "factors": [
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
                    for f in factors
                ],
            }
        )

    return results[0] if strand_code else {"recommendation_id": rec.id, "strands": results}
