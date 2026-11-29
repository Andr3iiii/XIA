"""Academic Profile Processing Service (GWA & separate Academic Dispersion)."""

import math
from typing import Dict, List, Tuple

from app.models.student import AcademicRecord

CANONICAL_SUBJECT_CODES = [
    "math",
    "science",
    "english",
    "ict",
    "filipino",
    "social_studies",
    "tle_business",
]


def compute_academic_metrics(records: List[AcademicRecord]) -> Tuple[float, float, Dict[str, float]]:
    """
    Validate official 0-100 subject grades and compute:
    - academic_gwa: Overall Academic Achievement (mean of final grades)
    - academic_balance_std: Population standard deviation across subjects
      (kept strictly separate from GWA so uniformly low grades are never
      interpreted as strong academic performance).
    """
    grade_map: Dict[str, float] = {}
    for rec in records:
        grade = float(rec.final_grade)
        if grade < 0.0 or grade > 100.0:
            raise ValueError(f"Invalid subject grade {grade} for {rec.subject_code}; must be 0-100.")
        grade_map[rec.subject_code] = grade

    if not grade_map:
        return 0.0, 0.0, grade_map

    vals = list(grade_map.values())
    mean = sum(vals) / len(vals)
    variance = sum((v - mean) ** 2 for v in vals) / len(vals)
    std_dev = math.sqrt(variance)

    return round(mean, 2), round(std_dev, 2), grade_map
