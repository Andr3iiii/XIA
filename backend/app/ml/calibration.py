"""Probability calibration utilities using official scikit-learn tools."""

from typing import Dict, List

import numpy as np
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import brier_score_loss


def compute_multiclass_brier_score(
    y_true: np.ndarray,
    y_proba: np.ndarray,
    classes: List[str],
) -> float:
    """Compute mean one-vs-rest Brier score across all classes (lower is better)."""
    scores = []
    for idx, cls in enumerate(classes):
        y_bin = (y_true == cls).astype(int)
        scores.append(float(brier_score_loss(y_bin, y_proba[:, idx])))
    return round(float(np.mean(scores)), 4)


def calibrate_fitted_pipeline(
    base_estimator,
    X_train,
    y_train,
    method: str = "sigmoid",
    cv: int = 3,
) -> CalibratedClassifierCV:
    """
    Wrap an estimator with scikit-learn's CalibratedClassifierCV when dataset
    size per class supports internal CV calibration.
    """
    if method not in {"sigmoid", "isotonic"}:
        raise ValueError("Calibration method must be 'sigmoid' or 'isotonic'.")
    calibrator = CalibratedClassifierCV(estimator=base_estimator, method=method, cv=cv)
    calibrator.fit(X_train, y_train)
    return calibrator


def summarize_calibration(
    y_true: np.ndarray,
    raw_proba: np.ndarray,
    calibrated_proba: np.ndarray | None,
    classes: List[str],
) -> Dict[str, float | None]:
    raw_brier = compute_multiclass_brier_score(y_true, raw_proba, classes)
    cal_brier = (
        compute_multiclass_brier_score(y_true, calibrated_proba, classes)
        if calibrated_proba is not None
        else None
    )
    return {
        "raw_multiclass_brier": raw_brier,
        "calibrated_multiclass_brier": cal_brier,
    }
