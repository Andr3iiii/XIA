"""Model evaluation utilities using official scikit-learn metrics."""

from typing import Any, Dict, List

import numpy as np
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    top_k_accuracy_score,
)

from app.ml.calibration import compute_multiclass_brier_score
from app.ml.feature_schema import CANONICAL_STRAND_CLASSES


def evaluate_multiclass_predictions(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    y_proba: np.ndarray,
    classes: List[str] | None = None,
) -> Dict[str, Any]:
    """
    Compute complete 7-class evaluation metrics required by Section 10.4:
    Accuracy, Per-Class Precision/Recall/F1, Macro F1, Confusion Matrix,
    Top-3 Accuracy, and Multiclass Brier Score.
    """
    label_order = list(classes) if classes is not None else list(CANONICAL_STRAND_CLASSES)
    y_true_arr = np.asarray(y_true, dtype=str)
    y_pred_arr = np.asarray(y_pred, dtype=str)

    overall_accuracy = float(accuracy_score(y_true_arr, y_pred_arr))
    macro_f1 = float(f1_score(y_true_arr, y_pred_arr, labels=label_order, average="macro", zero_division=0))
    weighted_f1 = float(f1_score(y_true_arr, y_pred_arr, labels=label_order, average="weighted", zero_division=0))

    k = min(3, len(label_order))
    top3_accuracy = float(
        top_k_accuracy_score(y_true_arr, y_proba, k=k, labels=label_order)
    )

    cm = confusion_matrix(y_true_arr, y_pred_arr, labels=label_order).tolist()
    report_dict = classification_report(
        y_true_arr,
        y_pred_arr,
        labels=label_order,
        output_dict=True,
        zero_division=0,
    )

    per_class = {}
    for cls in label_order:
        stats = report_dict.get(cls, {})
        per_class[cls] = {
            "precision": round(float(stats.get("precision", 0.0)), 4),
            "recall": round(float(stats.get("recall", 0.0)), 4),
            "f1_score": round(float(stats.get("f1-score", 0.0)), 4),
            "support": int(stats.get("support", 0)),
        }

    brier = compute_multiclass_brier_score(y_true_arr, y_proba, label_order)

    return {
        "n_evaluated": int(len(y_true_arr)),
        "classes": label_order,
        "accuracy": round(overall_accuracy, 4),
        "macro_f1": round(macro_f1, 4),
        "weighted_f1": round(weighted_f1, 4),
        "top_3_accuracy": round(top3_accuracy, 4),
        "multiclass_brier_score": brier,
        "per_class": per_class,
        "confusion_matrix": cm,
    }
