# StrandPath XAI — Datasets Directory Governance

- `raw/`: Place approved, institutional or panel-validated historical counseling datasets here (strictly git-ignored).
- `processed/`: Derived training/evaluation feature matrices matching `backend/app/ml/feature_schema.py` (strictly git-ignored).

## Mandatory Data Ethics & Scientific Integrity Rules
1. **Never commit confidential student records, PII, or credentials to source control.**
2. **Label Provenance:** Ground-truth `target_strand` labels must come from approved RGC-validated counseling recommendations or formally reviewed research datasets—never blindly assume an enrolled strand is optimal.
3. **Zero Tester Bots in ML Training:** The 10 student tester bots (`bot1.demobot`–`bot10.demobot`) are functional QA data only.
4. **Distinguish Evaluation Respondents:** The 60 usability/ISO-25010 research evaluation respondents must not be treated as sufficient 7-class Random Forest training volume.
