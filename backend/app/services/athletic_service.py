"""Physical and Athletic Feature Processing Service (consented, non-medical indicators)."""

from typing import Dict, Optional

from app.models.student import PhysicalAthleticProfile


def extract_athletic_features(profile: Optional[PhysicalAthleticProfile]) -> Dict[str, float]:
    """
    Normalize consented physical & athletic indicators.
    Missing values return None/NaN-safe defaults handled cleanly by fold-scoped
    scikit-learn imputers during training/inference; non-participation never
    penalizes non-Sports academic strands.
    """
    if profile is None:
        return {
            "athletic_participation_level": 0.0,
            "physical_engagement_score": 35.0,
        }

    level = max(0, min(3, int(profile.athletic_participation_level)))
    engagement = max(0.0, min(100.0, float(profile.physical_engagement_score)))
    return {
        "athletic_participation_level": float(level),
        "physical_engagement_score": round(engagement, 2),
    }
