"""
Reproducible Random Forest training pipeline using official scikit-learn libraries.

MANDATORY GOVERNANCE:
- Uses sklearn.ensemble.RandomForestClassifier (never implemented from scratch).
- Uses leak-free Pipeline + StratifiedGroupKFold (grouped by student_id when present).
- Inspects 7-class imbalance before applying class_weight='balanced'.
- Never fabricates training datasets or treats the 10 functional tester bots as training data.
"""

from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
from typing import Any, Dict, Optional

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedGroupKFold, StratifiedKFold, cross_val_predict
from sklearn.pipeline import Pipeline

from app.ml.evaluate import evaluate_multiclass_predictions
from app.ml.feature_schema import (
    CANONICAL_STRAND_CLASSES,
    FEATURE_KEYS,
    validate_training_dataframe,
)
from app.ml.preprocessing import build_preprocessing_transformer


def compute_schema_hash() -> str:
    return hashlib.sha256(",".join(FEATURE_KEYS).encode("utf-8")).hexdigest()[:16]


def inspect_class_imbalance(y: pd.Series) -> Dict[str, Any]:
    counts = {cls: int((y == cls).sum()) for cls in CANONICAL_STRAND_CLASSES}
    non_zero = [c for c in counts.values() if c > 0]
    min_count = min(non_zero) if non_zero else 0
    max_count = max(non_zero) if non_zero else 0
    imbalance_ratio = round(max_count / min_count, 2) if min_count > 0 else float("inf")
    use_balanced_weights = imbalance_ratio >= 1.5
    return {
        "class_counts": counts,
        "min_class_count": min_count,
        "max_class_count": max_count,
        "imbalance_ratio": imbalance_ratio,
        "recommended_class_weight": "balanced" if use_balanced_weights else None,
    }


def train_random_forest_pipeline(
    dataset: pd.DataFrame,
    target_col: str = "target_strand",
    group_col: Optional[str] = "student_id",
    dataset_source: str = "unspecified_approved_dataset",
    model_version: str = "rf-v1.0.0",
    artifacts_dir: Optional[Path] = None,
    n_splits: int = 5,
    random_state: int = 42,
    rf_params: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Train and cross-validate a 7-class scikit-learn RandomForestClassifier pipeline
    and optionally persist versioned joblib + metadata artifacts.
    """
    X, y = validate_training_dataframe(dataset, target_col=target_col)
    imbalance_report = inspect_class_imbalance(y)

    present_classes = sorted(y.unique().tolist())
    missing_classes = sorted(set(CANONICAL_STRAND_CLASSES) - set(present_classes))
    if missing_classes:
        raise ValueError(
            f"Training dataset must contain examples for all 7 canonical strands. Missing: {missing_classes}"
        )

    min_per_class = imbalance_report["min_class_count"]
    effective_splits = max(2, min(n_splits, min_per_class))

    params: Dict[str, Any] = {
        "n_estimators": 200,
        "max_depth": 12,
        "min_samples_leaf": 2,
        "class_weight": imbalance_report["recommended_class_weight"],
        "random_state": random_state,
        "n_jobs": -1,
    }
    if rf_params:
        params.update(rf_params)

    pipeline = Pipeline(
        steps=[
            ("preprocessor", build_preprocessing_transformer()),
            ("classifier", RandomForestClassifier(**params)),
        ]
    )

    if group_col and group_col in dataset.columns:
        groups = dataset[group_col].astype(str)
        splitter = StratifiedGroupKFold(n_splits=effective_splits)
        cv_proba = cross_val_predict(
            pipeline, X, y, cv=splitter, groups=groups, method="predict_proba"
        )
        split_strategy = f"StratifiedGroupKFold(n_splits={effective_splits}, group={group_col})"
    else:
        splitter = StratifiedKFold(n_splits=effective_splits, shuffle=True, random_state=random_state)
        cv_proba = cross_val_predict(pipeline, X, y, cv=splitter, method="predict_proba")
        split_strategy = f"StratifiedKFold(n_splits={effective_splits})"

    # Fit final pipeline on full validated dataset after out-of-fold CV evaluation
    pipeline.fit(X, y)
    fitted_classes = pipeline.named_steps["classifier"].classes_.tolist()
    cv_pred = np.asarray([fitted_classes[idx] for idx in np.argmax(cv_proba, axis=1)])

    evaluation = evaluate_multiclass_predictions(
        y_true=y.to_numpy(),
        y_pred=cv_pred,
        y_proba=cv_proba,
        classes=fitted_classes,
    )

    metadata: Dict[str, Any] = {
        "model_version": model_version,
        "algorithm": "sklearn.ensemble.RandomForestClassifier",
        "explainability": "shap.TreeExplainer",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset_source": dataset_source,
        "dataset_size": int(len(dataset)),
        "feature_keys": FEATURE_KEYS,
        "feature_schema_hash": compute_schema_hash(),
        "classes": fitted_classes,
        "split_strategy": split_strategy,
        "imbalance_audit": imbalance_report,
        "hyperparameters": params,
        "cross_validation_metrics": evaluation,
        "limitations": [
            "Model class probabilities represent alignment with the training dataset, never a guarantee of future academic success.",
            "SHAP explains trained Random Forest behavior and does not independently prove label validity or institutional fairness.",
        ],
    }

    if artifacts_dir is not None:
        artifacts_dir.mkdir(parents=True, exist_ok=True)
        model_path = artifacts_dir / "random_forest.joblib"
        meta_path = artifacts_dir / "model_metadata.json"
        joblib.dump(pipeline, model_path)
        meta_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    return {"pipeline": pipeline, "metadata": metadata}
