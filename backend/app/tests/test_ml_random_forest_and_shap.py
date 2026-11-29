"""
Phase 4 Machine Learning & Explainable AI Tests:
- Feature schema consistency & strict anti-leakage rejection
- Official sklearn.ensemble.RandomForestClassifier training via StratifiedGroupKFold
- 7-class predict_proba, deterministic Top-3 ranking, joblib save/load
- Official shap.TreeExplainer multiclass extraction & ExplanationFactor[] contract
"""

import numpy as np
import pandas as pd
import pytest

from app.ml.explain import explain_all_classes
from app.ml.feature_schema import (
    CANONICAL_STRAND_CLASSES,
    FEATURE_KEYS,
    assert_no_leakage_columns,
    validate_feature_dict,
)
from app.ml.model_loader import load_model_bundle
from app.ml.predict import predict_ranked_strands
from app.ml.train import train_random_forest_pipeline


def _build_synthetic_unit_test_dataset(n_per_class: int = 12) -> pd.DataFrame:
    """
    Strictly in-memory synthetic fixture ONLY for testing scikit-learn + SHAP code mechanics.
    NEVER persisted as production model artifacts or reported as real thesis accuracy.
    """
    rng = np.random.default_rng(42)
    rows = []
    student_counter = 1

    profiles = {
        "STEM": {"grade_math": 94, "grade_science": 94, "apt_numerical": 90, "apt_scientific": 90, "int_science_research": 90},
        "ABM": {"grade_math": 89, "grade_tle": 93, "apt_analytical": 88, "int_business_entrep": 92},
        "HUMSS": {"grade_english": 94, "grade_social_studies": 93, "apt_verbal": 90, "int_comm_language": 90, "int_social_helping": 88},
        "GAS": {"academic_gwa": 86, "apt_verbal": 78, "apt_analytical": 78},
        "TVL-ICT": {"grade_ict": 94, "grade_tle": 91, "apt_technical": 92, "int_tech_computing": 92, "int_practical_handson": 88},
        "Arts and Design": {"grade_english": 88, "int_creative_arts": 95, "int_comm_language": 84},
        "Sports": {"physical_engagement_score": 92, "athletic_participation_level": 3, "int_practical_handson": 86, "int_social_helping": 84},
    }

    for strand in CANONICAL_STRAND_CLASSES:
        boosts = profiles[strand]
        for _ in range(n_per_class):
            row = {k: float(np.clip(rng.normal(68, 8), 40, 95)) for k in FEATURE_KEYS}
            row["athletic_participation_level"] = float(rng.integers(0, 2))
            row["physical_engagement_score"] = float(np.clip(rng.normal(40, 10), 10, 75))
            for k, v in boosts.items():
                if k == "athletic_participation_level":
                    row[k] = float(v)
                else:
                    row[k] = float(np.clip(rng.normal(v, 3.5), 0, 100))
            row["academic_gwa"] = round(
                float(
                    np.mean(
                        [
                            row["grade_math"],
                            row["grade_science"],
                            row["grade_english"],
                            row["grade_ict"],
                            row["grade_filipino"],
                            row["grade_social_studies"],
                            row["grade_tle"],
                        ]
                    )
                ),
                2,
            )
            row["student_id"] = f"SYN-TEST-{student_counter:04d}"
            row["target_strand"] = strand
            student_counter += 1
            rows.append(row)

    return pd.DataFrame(rows)


def test_anti_leakage_blocks_pathway_preferences():
    with pytest.raises(ValueError, match="Anti-leakage violation"):
        assert_no_leakage_columns(["grade_math", "primary_pathway_id"])

    with pytest.raises(ValueError, match="Anti-leakage violation"):
        validate_feature_dict({"grade_math": 90, "selected_pathway_ids": ["engineering"]})


def test_random_forest_training_joblib_prediction_and_multiclass_shap(tmp_path):
    df = _build_synthetic_unit_test_dataset(n_per_class=12)
    result = train_random_forest_pipeline(
        dataset=df,
        dataset_source="unit_test_mechanical_fixture_only",
        model_version="rf-unit-test",
        artifacts_dir=tmp_path,
        n_splits=3,
        rf_params={"n_estimators": 40, "max_depth": 8, "random_state": 42},
    )

    meta = result["metadata"]
    assert meta["algorithm"] == "sklearn.ensemble.RandomForestClassifier"
    assert meta["explainability"] == "shap.TreeExplainer"
    assert set(meta["classes"]) == set(CANONICAL_STRAND_CLASSES)
    assert "macro_f1" in meta["cross_validation_metrics"]
    assert "top_3_accuracy" in meta["cross_validation_metrics"]
    assert len(meta["cross_validation_metrics"]["confusion_matrix"]) == 7

    # Reload via joblib loader
    bundle = load_model_bundle(
        model_path=tmp_path / "random_forest.joblib",
        metadata_path=tmp_path / "model_metadata.json",
    )
    assert bundle is not None
    assert len(bundle.classes) == 7

    # Predict 7 classes + deterministic Top-3 ranking
    sample_features = df.iloc[0][FEATURE_KEYS].to_dict()
    ranked = predict_ranked_strands(bundle, sample_features)
    assert len(ranked) == 7
    assert [r["rank"] for r in ranked] == [1, 2, 3, 4, 5, 6, 7]
    assert sum(r["model_score"] for r in ranked) == pytest.approx(1.0, abs=0.02)

    # Multiclass SHAP TreeExplainer across all 7 classes
    explanations = explain_all_classes(bundle, sample_features, top_k_factors=8)
    assert len(explanations) == 7
    for strand_code, exp in explanations.items():
        assert exp["explanation_source"] == "shap_tree_explainer"
        assert isinstance(exp["base_value"], float)
        assert len(exp["factors"]) == 8
        first_factor = exp["factors"][0]
        assert set(first_factor.keys()) >= {
            "feature_key",
            "feature_name",
            "feature_value",
            "shap_value",
            "importance",
            "direction",
            "human_readable_explanation",
        }
        assert first_factor["direction"] in {"positive", "negative", "negligible"}
