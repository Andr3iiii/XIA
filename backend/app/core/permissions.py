from enum import Enum


class UserRole(str, Enum):
    STUDENT = "student"
    COUNSELOR = "counselor"
    ADMIN = "admin"


CANONICAL_STRANDS = [
    "STEM",
    "ABM",
    "HUMSS",
    "GAS",
    "TVL-ICT",
    "Arts and Design",
    "Sports",
]

STRAND_CODE_TO_CANONICAL = {
    "STEM": "STEM",
    "ABM": "ABM",
    "HUMSS": "HUMSS",
    "GAS": "GAS",
    "TVL_ICT": "TVL-ICT",
    "TVL-ICT": "TVL-ICT",
    "ARTS_DESIGN": "Arts and Design",
    "Arts and Design": "Arts and Design",
    "SPORTS": "Sports",
    "Sports": "Sports",
}

CANONICAL_TO_STRAND_CODE = {
    "STEM": "STEM",
    "ABM": "ABM",
    "HUMSS": "HUMSS",
    "GAS": "GAS",
    "TVL-ICT": "TVL_ICT",
    "Arts and Design": "ARTS_DESIGN",
    "Sports": "SPORTS",
}

CANONICAL_APTITUDE_DOMAINS = [
    "numerical",
    "logical",
    "verbal",
    "analytical",
    "scientific",
    "technical",
]

CANONICAL_INTEREST_DOMAINS = [
    "science_research",
    "technology_computing",
    "business_entrepreneurship",
    "social_helping",
    "communication_language",
    "creative_arts",
    "practical_handson",
]

LIFECYCLE_STAGES = [
    "profile_pending",
    "assessment_pending",
    "assessment_completed",
    "recommendation_generated",
    "counselor_review",
    "report_released",
]
