from datetime import datetime
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field


class AptitudeQuestionCreate(BaseModel):
    question_code: Optional[str] = None
    domain: Literal["numerical", "logical", "verbal", "analytical", "scientific", "technical"]
    prompt: str = Field(..., min_length=5)
    option_a: str = Field(..., min_length=1)
    option_b: str = Field(..., min_length=1)
    option_c: str = Field(..., min_length=1)
    option_d: str = Field(..., min_length=1)
    correct_option: Literal["A", "B", "C", "D"]
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    is_active: bool = True


class AptitudeQuestionOut(BaseModel):
    id: str
    question_code: str
    domain: str
    prompt: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    difficulty: str
    is_active: bool
    correct_option: Optional[str] = None  # Hidden from students


class InterestQuestionCreate(BaseModel):
    question_code: Optional[str] = None
    domain: Literal[
        "science_research",
        "technology_computing",
        "business_entrepreneurship",
        "social_helping",
        "communication_language",
        "creative_arts",
        "practical_handson",
    ]
    subscale: Optional[str] = None
    statement: str = Field(..., min_length=5)
    is_active: bool = True


class InterestQuestionOut(BaseModel):
    id: str
    question_code: str
    domain: str
    subscale: Optional[str] = None
    statement: str
    is_active: bool


class AptitudeDraftUpdate(BaseModel):
    answers: Dict[str, Literal["A", "B", "C", "D"]] = Field(default_factory=dict)
    current_index: int = Field(default=0, ge=0)


class AptitudeSubmitRequest(BaseModel):
    answers: Dict[str, Literal["A", "B", "C", "D"]] = Field(..., min_length=1)


class AptitudeAttemptOut(BaseModel):
    id: str
    student_id: str
    attempt_number: int
    status: str
    current_index: int
    raw_score: int
    total_questions: int
    overall_percentage: float
    domain_scores: Dict[str, dict]
    started_at: datetime
    submitted_at: Optional[datetime] = None


class InterestDraftUpdate(BaseModel):
    responses: Dict[str, int] = Field(default_factory=dict)
    current_page: int = Field(default=0, ge=0)


class InterestSubmitRequest(BaseModel):
    responses: Dict[str, int] = Field(..., min_length=1)


class InterestAttemptOut(BaseModel):
    id: str
    student_id: str
    attempt_number: int
    status: str
    current_page: int
    domain_scores: Dict[str, dict]
    subscale_scores: Dict[str, float]
    started_at: datetime
    submitted_at: Optional[datetime] = None


class BulkImportValidationError(BaseModel):
    row_number: int
    message: str


class BulkImportResult(BaseModel):
    bank_type: str
    mode: str
    filename: str
    total_rows: int
    imported_rows: int
    rejected_rows: int
    domain_distribution: Dict[str, int]
    errors: List[BulkImportValidationError]
