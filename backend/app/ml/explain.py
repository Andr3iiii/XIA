"""
Multiclass SHAP TreeExplainer integration using the official `shap` Python library.

Handles both modern SHAP (>= 0.45) 3D ndarray output shape (n_samples, n_features, n_classes)
and legacy list-of-2D-arrays output shape, producing the stable ExplanationFactor[] contract.
"""

from typing import Any, Dict, List, Tuple

import numpy as np
import shap

from app.core.permissions import CANONICAL_TO_STRAND_CODE
from app.ml.feature_schema import (
    FEATURE_KEYS,
    FEATURE_SPEC_BY_KEY,
    features_to_dataframe,
    format_feature_value,
)
from app.ml.model_loader import LoadedModelBundle

NEGLIGIBLE_THRESHOLD = 0.005


def _extract_class_shap_vector(
    shap_values: Any,
    expected_value: Any,
    class_index: int,
    n_features: int,
) -> Tuple[np.ndarray, float]:
    """
    Safely extract the 1D attribution vector (n_features,) and scalar expected_value
    for a target class index across SHAP versions.
    """
    if isinstance(shap_values, list):
        # Legacy SHAP: list of n_classes arrays, each (n_samples, n_features)
        arr = np.asarray(shap_values[class_index])
        vec = arr[0] if arr.ndim == 2 else arr
    else:
        arr = np.asarray(shap_values)
        if arr.ndim == 3:
            # Modern SHAP (>= 0.45): (n_samples, n_features, n_classes)
            vec = arr[0, :, class_index]
        elif arr.ndim == 2 and arr.shape[0] == n_features:
            vec = arr[:, class_index]
        elif arr.ndim == 2 and arr.shape[1] == n_features:
            vec = arr[0, :]
        else:
            raise ValueError(
                f"Unexpected multiclass SHAP output shape {arr.shape} for {n_features} features."
            )

    if len(vec) != n_features:
        raise ValueError(
            f"Extracted SHAP vector length {len(vec)} does not match expected feature count {n_features}."
        )

    exp_arr = np.asarray(expected_value).reshape(-1)
    base_val = float(exp_arr[class_index]) if len(exp_arr) > class_index else float(exp_arr[0])
    return np.asarray(vec, dtype=float), base_val


def _build_human_readable_explanation(
    feature_name: str,
    formatted_value: str,
    strand_name: str,
    direction: str,
) -> str:
    if direction == "positive":
        return (
            f"{feature_name} ({formatted_value}) shifted the Random Forest alignment output "
            f"positively toward {strand_name} relative to the model baseline."
        )
    if direction == "negative":
        return (
            f"{feature_name} ({formatted_value}) shifted the Random Forest alignment output "
            f"away from {strand_name} relative to the model baseline."
        )
    return (
        f"{feature_name} ({formatted_value}) had a negligible effect on {strand_name} "
        f"alignment relative to the model baseline."
    )


def explain_all_classes(
    bundle: LoadedModelBundle,
    feature_dict: Dict[str, Any],
    top_k_factors: int = 10,
) -> Dict[str, Dict[str, Any]]:
    """
    Run shap.TreeExplainer on the fitted RandomForestClassifier inside the pipeline
    and return class-keyed ExplanationFactor[] payloads for all 7 strands.
    """
    X_df = features_to_dataframe([feature_dict])
    preprocessor = bundle.pipeline.named_steps["preprocessor"]
    classifier = bundle.pipeline.named_steps["classifier"]

    X_transformed = preprocessor.transform(X_df)
    explainer = shap.TreeExplainer(classifier)
    raw_shap = explainer.shap_values(X_transformed)
    expected_value = explainer.expected_value

    results: Dict[str, Dict[str, Any]] = {}
    for class_idx, strand_name in enumerate(bundle.classes):
        vec, base_val = _extract_class_shap_vector(
            raw_shap, expected_value, class_idx, n_features=len(FEATURE_KEYS)
        )

        factors: List[Dict[str, Any]] = []
        for feat_idx, feat_key in enumerate(FEATURE_KEYS):
            shap_val = float(vec[feat_idx])
            numeric_val = float(X_transformed[0, feat_idx])
            spec = FEATURE_SPEC_BY_KEY[feat_key]
            formatted_val = format_feature_value(feat_key, numeric_val)

            if shap_val > NEGLIGIBLE_THRESHOLD:
                direction = "positive"
            elif shap_val < -NEGLIGIBLE_THRESHOLD:
                direction = "negative"
            else:
                direction = "negligible"

            factors.append(
                {
                    "feature_key": feat_key,
                    "feature_name": spec.display_name,
                    "feature_value": formatted_val,
                    "numeric_value": round(numeric_val, 2),
                    "shap_value": round(shap_val, 4),
                    "importance": round(abs(shap_val), 4),
                    "direction": direction,
                    "human_readable_explanation": _build_human_readable_explanation(
                        spec.display_name, formatted_val, strand_name, direction
                    ),
                }
            )

        factors.sort(key=lambda f: f["importance"], reverse=True)
        strand_code = CANONICAL_TO_STRAND_CODE.get(strand_name, strand_name)
        results[strand_code] = {
            "strand_code": strand_code,
            "strand_name": strand_name,
            "base_value": round(base_val, 4),
            "output_space": "probability",
            "explanation_source": "shap_tree_explainer",
            "factors": factors[:top_k_factors],
            "all_factors": factors,
        }

    return results
