# StrandPath XAI — Trained ML Artifacts

Approved production Random Forest pipelines are stored here after reproducible training & cross-validation via `backend/app/ml/train.py`:

- `random_forest.joblib` — Fitted `scikit-learn` `Pipeline(preprocessor, RandomForestClassifier)`
- `model_metadata.json` — Model version, feature schema hash, 7 canonical classes, dataset provenance, imbalance audit, and real CV metrics

> **Honesty Fallback Rule:** When `random_forest.joblib` is not yet present (because an approved institutional training dataset has not been finalized), the FastAPI backend transparently operates in clearly labeled `simulated_demo_rule` prototype mode and never claims to run a trained Random Forest or real SHAP.
