"""
Single source of truth for StrandPath XAI Random Forest feature schema.

Guarantees train-serve consistency and enforces the strict Anti-Leakage Rule:
student pathway preferences, identifiers, demographics, and counseling notes
must NEVER enter the Random Forest feature vector.
"""

from dataclasses import dataclass
from typing import Any, Dict, Iterable, List, Tuple

import pandas as pd


CANONICAL_STRAND_CLASSES: List[str] = [
    "STEM",
    "ABM",
    "HUMSS",
    "GAS",
    "TVL-ICT",
    "Arts and Design",
    "Sports",
]


@dataclass(frozen=True)
class FeatureSpec:
    key: str
    display_name: str
    category: str  # Academic | Aptitude | Interest | Physical/Athletic
    dtype: str
    min_value: float
    max_value: float
    unit: str
    source: str
    justification: str


# Core 23 validated model features (academic_balance_std is tracked separately
# and only enabled if validated via Phase 4 ablation).
CORE_FEATURE_SPECS: List[FeatureSpec] = [
    # Academic (7 official Grade 10 subjects + GWA)
    FeatureSpec("grade_math", "Mathematics Grade", "Academic", "float", 0.0, 100.0, "/ 100", "Registrar", "Quantitative base for STEM/ABM/TVL-ICT"),
    FeatureSpec("grade_science", "Science Grade", "Academic", "float", 0.0, 100.0, "/ 100", "Registrar", "Scientific inquiry base for STEM/Sports"),
    FeatureSpec("grade_english", "English Grade", "Academic", "float", 0.0, 100.0, "/ 100", "Registrar", "Verbal literacy for HUMSS/ABM/GAS"),
    FeatureSpec("grade_ict", "ICT Grade", "Academic", "float", 0.0, 100.0, "/ 100", "Registrar", "Computing competency for TVL-ICT/STEM"),
    FeatureSpec("grade_filipino", "Filipino Grade", "Academic", "float", 0.0, 100.0, "/ 100", "Registrar", "Language/cultural literacy for HUMSS/Arts and Design"),
    FeatureSpec("grade_social_studies", "Social Studies Grade", "Academic", "float", 0.0, 100.0, "/ 100", "Registrar", "Civic/social reasoning for HUMSS/GAS"),
    FeatureSpec("grade_tle", "TLE (Entrepreneurship & Applied Skills) Grade", "Academic", "float", 0.0, 100.0, "/ 100", "Registrar", "Applied enterprise/technical skills for ABM/TVL-ICT"),
    FeatureSpec("academic_gwa", "General Weighted Average (GWA)", "Academic", "float", 0.0, 100.0, "/ 100", "Academic Service", "Overall academic achievement level"),
    # Aptitude (6 canonical domains, 0-100%)
    FeatureSpec("apt_numerical", "Numerical Reasoning", "Aptitude", "float", 0.0, 100.0, "%", "Aptitude Assessment", "Objective quantitative reasoning"),
    FeatureSpec("apt_logical", "Logical Reasoning", "Aptitude", "float", 0.0, 100.0, "%", "Aptitude Assessment", "Deductive & structured reasoning"),
    FeatureSpec("apt_verbal", "Verbal Reasoning", "Aptitude", "float", 0.0, 100.0, "%", "Aptitude Assessment", "Reading comprehension & verbal analysis"),
    FeatureSpec("apt_analytical", "Analytical Reasoning", "Aptitude", "float", 0.0, 100.0, "%", "Aptitude Assessment", "Data interpretation & multi-step breakdown"),
    FeatureSpec("apt_scientific", "Scientific Reasoning", "Aptitude", "float", 0.0, 100.0, "%", "Aptitude Assessment", "Experimental & scientific reasoning"),
    FeatureSpec("apt_technical", "Technical Aptitude", "Aptitude", "float", 0.0, 100.0, "%", "Aptitude Assessment", "Systems, spatial & technical troubleshooting"),
    # Career Interest (7 canonical domains, normalized 0-100)
    FeatureSpec("int_science_research", "Science and Research Interest", "Interest", "float", 0.0, 100.0, "/ 100", "Career Interest Assessment", "Motivation toward scientific inquiry"),
    FeatureSpec("int_tech_computing", "Technology and Computing Interest", "Interest", "float", 0.0, 100.0, "/ 100", "Career Interest Assessment", "Motivation toward software/ICT systems"),
    FeatureSpec("int_business_entrep", "Business and Entrepreneurship Interest", "Interest", "float", 0.0, 100.0, "/ 100", "Career Interest Assessment", "Motivation toward finance & enterprise"),
    FeatureSpec("int_social_helping", "Social and Helping Interest", "Interest", "float", 0.0, 100.0, "/ 100", "Career Interest Assessment", "Motivation toward community & helping roles"),
    FeatureSpec("int_comm_language", "Communication and Language Interest", "Interest", "float", 0.0, 100.0, "/ 100", "Career Interest Assessment", "Motivation toward writing, debate & media"),
    FeatureSpec("int_creative_arts", "Creative Arts and Design Interest", "Interest", "float", 0.0, 100.0, "/ 100", "Career Interest Assessment", "Motivation toward visual/performing arts"),
    FeatureSpec("int_practical_handson", "Practical and Hands-on Interest", "Interest", "float", 0.0, 100.0, "/ 100", "Career Interest Assessment", "Motivation toward applied & kinesthetic work"),
    # Physical & Athletic Context (consented, non-medical indicators)
    FeatureSpec("athletic_participation_level", "Athletic Participation Level", "Physical/Athletic", "int", 0.0, 3.0, "/ 3", "Athletic Context", "Documented recreational/varsity/competitive participation"),
    FeatureSpec("physical_engagement_score", "Physical & Athletic Engagement", "Physical/Athletic", "float", 0.0, 100.0, "/ 100", "Athletic Context", "Consented physical training/movement engagement"),
]

FEATURE_SPEC_BY_KEY: Dict[str, FeatureSpec] = {spec.key: spec for spec in CORE_FEATURE_SPECS}
FEATURE_KEYS: List[str] = [spec.key for spec in CORE_FEATURE_SPECS]

# Explicitly prohibited fields that must NEVER appear in ML inputs (Anti-Leakage Rule)
PROHIBITED_FEATURES: set[str] = {
    "user_id",
    "student_id",
    "student_number",
    "full_name",
    "email",
    "section",
    "adviser",
    "selected_pathway_ids",
    "primary_pathway_id",
    "is_undecided",
    "personal_reflection",
    "preferred_college_course",
    "desired_career",
    "preferred_strand",
    "enrolled_strand",
    "counselor_notes",
    "consultation_status",
    "top_strand",
}


def assert_no_leakage_columns(columns: Iterable[str]) -> None:
    leaked = sorted(PROHIBITED_FEATURES.intersection(set(columns)))
    if leaked:
        raise ValueError(
            f"Anti-leakage violation: prohibited feature(s) detected in ML input: {leaked}"
        )


def validate_feature_dict(features: Dict[str, Any]) -> Dict[str, float]:
    """Validate keys, anti-leakage policy, and numeric bounds for a single feature vector."""
    assert_no_leakage_columns(features.keys())
    cleaned: Dict[str, float] = {}
    for spec in CORE_FEATURE_SPECS:
        if spec.key not in features or features[spec.key] is None:
            cleaned[spec.key] = float("nan")
            continue
        val = float(features[spec.key])
        if val < spec.min_value or val > spec.max_value:
            raise ValueError(
                f"Feature '{spec.key}' value {val} out of valid bounds [{spec.min_value}, {spec.max_value}]."
            )
        cleaned[spec.key] = val
    return cleaned


def features_to_dataframe(feature_rows: List[Dict[str, Any]]) -> pd.DataFrame:
    """Convert validated feature dicts into a canonical-column pandas DataFrame."""
    validated = [validate_feature_dict(row) for row in feature_rows]
    return pd.DataFrame(validated, columns=FEATURE_KEYS)


def format_feature_value(feature_key: str, numeric_value: float) -> str:
    spec = FEATURE_SPEC_BY_KEY.get(feature_key)
    if not spec:
        return f"{numeric_value:.2f}"
    if feature_key == "athletic_participation_level":
        labels = {0: "None (0/3)", 1: "Recreational (1/3)", 2: "Varsity / Club (2/3)", 3: "Division / Regional+ (3/3)"}
        return labels.get(int(round(numeric_value)), f"{int(round(numeric_value))} / 3")
    if spec.unit == "%":
        return f"{round(numeric_value, 1)}%"
    return f"{round(numeric_value, 1)} {spec.unit}"


def validate_training_dataframe(df: pd.DataFrame, target_col: str = "target_strand") -> Tuple[pd.DataFrame, pd.Series]:
    """Validate an approved labeled training dataset prior to fold splitting."""
    if target_col not in df.columns:
        raise ValueError(f"Training dataset missing required target column '{target_col}'.")

    feature_cols_present = [c for c in df.columns if c != target_col and c != "student_id"]
    assert_no_leakage_columns(feature_cols_present)

    missing_required = [k for k in FEATURE_KEYS if k not in df.columns]
    if missing_required:
        raise ValueError(f"Training dataset missing required schema columns: {missing_required}")

    invalid_labels = sorted(set(df[target_col].dropna().unique()) - set(CANONICAL_STRAND_CLASSES))
    if invalid_labels:
        raise ValueError(f"Training dataset contains non-canonical strand label(s): {invalid_labels}")

    X = df[FEATURE_KEYS].copy()
    for spec in CORE_FEATURE_SPECS:
        col_vals = X[spec.key].dropna()
        if ((col_vals < spec.min_value) | (col_vals > spec.max_value)).any():
            raise ValueError(
                f"Training column '{spec.key}' contains out-of-range values outside [{spec.min_value}, {spec.max_value}]."
            )

    y = df[target_col].astype(str).copy()
    return X, y
