"""End-to-End Integration Test: Independent Assessments -> Retakes -> Recommendation -> Counselor Review -> Bulk/Single Release."""

from app.tests.conftest import auth_headers


def test_full_student_to_counselor_lifecycle_and_bulk_review_gate(client, seeded_env):
    s1_headers = auth_headers(client, "maya.santos", "student123")
    counselor_headers = auth_headers(client, "counselor", "counselor123")
    st1 = seeded_env["st1"]
    st2 = seeded_env["st2"]

    # 1. Student takes independent Aptitude Assessment (Attempt #1)
    apt_qs = client.get("/api/v1/assessments/aptitude/active", headers=s1_headers).json()
    assert len(apt_qs) == 6
    assert apt_qs[0]["correct_option"] is None  # Answer key hidden from student

    apt_answers = {q["id"]: "A" for q in apt_qs}
    sub1 = client.post("/api/v1/assessments/aptitude/submit", headers=s1_headers, json={"answers": apt_answers})
    assert sub1.status_code == 200
    assert sub1.json()["attempt_number"] == 1
    assert sub1.json()["overall_percentage"] == 100.0

    # 2. Student retakes Aptitude Assessment -> creates Attempt #2 without overwriting Attempt #1
    sub2 = client.post("/api/v1/assessments/aptitude/submit", headers=s1_headers, json={"answers": apt_answers})
    assert sub2.status_code == 200
    assert sub2.json()["attempt_number"] == 2
    history = client.get("/api/v1/assessments/aptitude/history", headers=s1_headers).json()
    assert len(history) == 2

    # 3. Cannot generate recommendation yet because Career Interest is still incomplete!
    blocked_rec = client.post(f"/api/v1/recommendations/generate/{st1.id}", headers=s1_headers)
    assert blocked_rec.status_code == 400
    assert "Career Interest" in blocked_rec.json()["detail"]

    # 4. Student completes independent Career Interest Assessment
    int_qs = client.get("/api/v1/assessments/interest/active", headers=s1_headers).json()
    int_responses = {q["id"]: 5 if q["domain"] in {"science_research", "technology_computing"} else 3 for q in int_qs}
    int_sub = client.post("/api/v1/assessments/interest/submit", headers=s1_headers, json={"responses": int_responses})
    assert int_sub.status_code == 200

    # 5. Generate Recommendation (all 7 strands + Top 3 + explanations)
    rec_resp = client.post(f"/api/v1/recommendations/generate/{st1.id}", headers=s1_headers)
    assert rec_resp.status_code == 200
    rec = rec_resp.json()
    assert len(rec["ranked_strands"]) == 7
    assert len(rec["top_three"]) == 3
    assert rec["lifecycle_status"] == "recommendation_generated"

    # 6. Bulk release BEFORE Counselor Review MUST exclude both st1 (unreviewed) and st2 (incomplete)
    bulk_before = client.post(
        "/api/v1/reports/bulk-release",
        headers=counselor_headers,
        json={"student_ids": [st1.student_number, st2.student_number]},
    )
    assert bulk_before.status_code == 200
    assert bulk_before.json()["released_count"] == 0
    assert len(bulk_before.json()["excluded"]) == 2

    # 7. Counselor inspects SHAP explanation, records review & approves st1
    exp_resp = client.get(f"/api/v1/explanations/{rec['id']}", headers=counselor_headers)
    assert exp_resp.status_code == 200
    assert len(exp_resp.json()["strands"]) == 7

    approve_resp = client.post(
        f"/api/v1/counselors/recommendations/{rec['id']}/approve",
        headers=counselor_headers,
    )
    assert approve_resp.status_code == 200
    assert approve_resp.json()["lifecycle_status"] == "counselor_review"

    # 8. Bulk release AFTER approval releases st1 and still excludes incomplete st2
    bulk_after = client.post(
        "/api/v1/reports/bulk-release",
        headers=counselor_headers,
        json={"student_ids": [st1.student_number, st2.student_number], "counselor_message": "Approved for discussion."},
    )
    assert bulk_after.status_code == 200
    assert bulk_after.json()["released_count"] == 1
    assert bulk_after.json()["released_student_ids"] == [st1.student_number]
    assert len(bulk_after.json()["excluded"]) == 1

    # 9. Student receives notification & official released report
    notifs = client.get("/api/v1/notifications/me", headers=s1_headers).json()
    assert len(notifs) == 1
    assert notifs[0]["is_read"] is False

    report_resp = client.get("/api/v1/reports/me/latest", headers=s1_headers)
    assert report_resp.status_code == 200
    assert report_resp.json()["counselor_message"] == "Approved for discussion."


def test_production_random_forest_and_shap_api_integration(client, db_session, seeded_env, tmp_path):
    """Verify FastAPI recommendation & explanation endpoints serve real RF + SHAP artifacts cleanly."""
    from app.ml.model_loader import load_model_bundle
    from app.ml.train import train_random_forest_pipeline
    from app.services.recommendation_service import generate_recommendation_for_student
    from app.tests.test_ml_random_forest_and_shap import _build_synthetic_unit_test_dataset

    s1_headers = auth_headers(client, "maya.santos", "student123")
    counselor_headers = auth_headers(client, "counselor", "counselor123")
    st1 = seeded_env["st1"]

    # Complete both independent assessments
    apt_qs = client.get("/api/v1/assessments/aptitude/active", headers=s1_headers).json()
    client.post("/api/v1/assessments/aptitude/submit", headers=s1_headers, json={"answers": {q["id"]: "A" for q in apt_qs}})
    int_qs = client.get("/api/v1/assessments/interest/active", headers=s1_headers).json()
    client.post("/api/v1/assessments/interest/submit", headers=s1_headers, json={"responses": {q["id"]: 5 for q in int_qs}})

    # Train temporary mechanical RF pipeline & reload via joblib
    df = _build_synthetic_unit_test_dataset(n_per_class=10)
    train_random_forest_pipeline(
        dataset=df,
        dataset_source="integration_test_fixture",
        model_version="rf-int-test-1.0",
        artifacts_dir=tmp_path,
        n_splits=3,
        rf_params={"n_estimators": 30, "max_depth": 8, "random_state": 42},
    )
    bundle = load_model_bundle(
        model_path=tmp_path / "random_forest.joblib",
        metadata_path=tmp_path / "model_metadata.json",
    )

    rec = generate_recommendation_for_student(db_session, st1, model_bundle_override=bundle)
    assert rec.model_version == "rf-int-test-1.0"
    assert rec.explanation_source == "shap_tree_explainer"

    # Counselor fetches real SHAP ExplanationFactor[] through FastAPI endpoint
    exp_resp = client.get(f"/api/v1/explanations/{rec.id}/strand/STEM", headers=counselor_headers)
    assert exp_resp.status_code == 200
    body = exp_resp.json()
    assert body["explanation_source"] == "shap_tree_explainer"
    assert body["model_version"] == "rf-int-test-1.0"
    assert len(body["factors"]) > 0
    assert "shap_value" in body["factors"][0]

