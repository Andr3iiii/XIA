"""Versioned Random Forest artifact loader with honest prototype fallback."""

import json
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

import joblib

from app.core.config import get_settings
from app.ml.feature_schema import FEATURE_KEYS


class LoadedModelBundle:
    def __init__(self, pipeline: Any, metadata: Dict[str, Any]):
        self.pipeline = pipeline
        self.metadata = metadata
        self.model_version: str = metadata.get("model_version", "rf-unknown")
        self.classes: list[str] = list(pipeline.named_steps["classifier"].classes_)


_cached_bundle: Optional[LoadedModelBundle] = None
_cached_mtime: Optional[float] = None


def clear_model_cache() -> None:
    global _cached_bundle, _cached_mtime
    _cached_bundle = None
    _cached_mtime = None


def load_model_bundle(
    model_path: Optional[Path] = None,
    metadata_path: Optional[Path] = None,
) -> Optional[LoadedModelBundle]:
    """
    Load the approved serialized RandomForest pipeline if present.
    Returns None when no approved model artifact exists yet so the backend
    transparently reports prototype mode instead of fabricating a trained model.
    """
    global _cached_bundle, _cached_mtime

    settings = get_settings()
    resolved_model = model_path or settings.ml_model_path
    resolved_meta = metadata_path or settings.ml_metadata_path

    if not resolved_model.exists():
        return None

    mtime = resolved_model.stat().st_mtime
    if _cached_bundle is not None and _cached_mtime == mtime and model_path is None:
        return _cached_bundle

    pipeline = joblib.load(resolved_model)
    metadata: Dict[str, Any] = {}
    if resolved_meta.exists():
        metadata = json.loads(resolved_meta.read_text(encoding="utf-8"))

    meta_features = metadata.get("feature_keys")
    if meta_features and list(meta_features) != FEATURE_KEYS:
        raise ValueError(
            "Loaded model artifact feature schema does not match backend/app/ml/feature_schema.py."
        )

    bundle = LoadedModelBundle(pipeline=pipeline, metadata=metadata)
    if model_path is None:
        _cached_bundle = bundle
        _cached_mtime = mtime
    return bundle


def get_model_status() -> Tuple[bool, Dict[str, Any]]:
    bundle = load_model_bundle()
    if bundle is None:
        return False, {
            "status": "prototype_fallback",
            "reason": "No approved trained random_forest.joblib artifact found in backend/ml_artifacts/.",
        }
    return True, {
        "status": "production_random_forest",
        "model_version": bundle.model_version,
        "classes": bundle.classes,
        "trained_at": bundle.metadata.get("trained_at"),
        "dataset_source": bundle.metadata.get("dataset_source"),
        "dataset_size": bundle.metadata.get("dataset_size"),
    }
