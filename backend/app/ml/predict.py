"""7-Class Random Forest prediction and deterministic Top-3 ranking."""

from typing import Any, Dict, List

from app.core.permissions import CANONICAL_TO_STRAND_CODE
from app.ml.feature_schema import features_to_dataframe
from app.ml.model_loader import LoadedModelBundle


def predict_ranked_strands(
    bundle: LoadedModelBundle,
    feature_dict: Dict[str, Any],
) -> List[Dict[str, Any]]:
    """
    Generate 7-class probabilities from the fitted scikit-learn RandomForestClassifier
    and rank all strands deterministically descending.
    """
    X_df = features_to_dataframe([feature_dict])
    proba_row = bundle.pipeline.predict_proba(X_df)[0]

    ranked = []
    for cls_name, prob in zip(bundle.classes, proba_row):
        ranked.append(
            {
                "strand_code": CANONICAL_TO_STRAND_CODE.get(cls_name, cls_name),
                "strand_name": cls_name,
                "model_score": round(float(prob), 4),
                "score_label": "Model-Estimated Alignment Score (Random Forest)",
            }
        )

    # Deterministic descending sort with alphabetical tie-break
    ranked.sort(key=lambda item: (-item["model_score"], item["strand_name"]))
    for idx, item in enumerate(ranked, start=1):
        item["rank"] = idx

    return ranked
