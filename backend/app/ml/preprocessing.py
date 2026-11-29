"""Leak-free scikit-learn preprocessing pipeline for StrandPath XAI."""

from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline

from app.ml.feature_schema import FEATURE_KEYS


def build_preprocessing_transformer() -> ColumnTransformer:
    """
    Build a scikit-learn ColumnTransformer with fold-scoped median imputation.
    Tree-based ensembles (RandomForestClassifier) do not require feature scaling,
    preserving exact original feature scales for interpretable SHAP reporting.
    """
    numeric_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
        ]
    )
    return ColumnTransformer(
        transformers=[
            ("numeric_features", numeric_pipeline, FEATURE_KEYS),
        ],
        remainder="drop",
        verbose_feature_names_out=False,
    )
