from datetime import datetime
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field


class ExplanationFactorOut(BaseModel):
    feature_key: str
    feature_name: str
    feature_value: str
    numeric_value: float
    shap_value: float
    importance: float
    direction: Literal["positive", "negative", "negligible"]
    human_readable_explanation: str


class StrandScoreOut(BaseModel):
    strand_code: str
    strand_name: str
    rank: int
    model_score: float
    score_label: str
    base_value: float
    summary_explanation: str
    factors: List[ExplanationFactorOut] = Field(default_factory=list)


class RecommendationOut(BaseModel):
    id: str
    student_id: str
    lifecycle_status: str
    model_version: str
    explanation_source: str
    top_strand: str
    academic_gwa: float
    academic_balance_std: float
    top_three: List[StrandScoreOut]
    ranked_strands: List[StrandScoreOut]
    disclaimer: str
    reviewed_by_counselor_id: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    generated_at: datetime


class CounselingNoteCreate(BaseModel):
    consultation_status: Literal["pending", "scheduled", "completed", "needs_followup"] = "completed"
    summary: str = Field(..., min_length=5, max_length=2000)
    discussed_strands: List[str] = Field(default_factory=list)
    follow_up_date: Optional[str] = None
    visible_to_student: bool = True


class CounselingNoteOut(BaseModel):
    id: str
    student_id: str
    counselor_id: str
    counselor_name: str
    consultation_status: str
    summary: str
    discussed_strands: List[str]
    follow_up_date: Optional[str] = None
    visible_to_student: bool
    created_at: datetime


class ReportReleaseRequest(BaseModel):
    counselor_message: Optional[str] = Field(None, max_length=1500)


class BulkReportReleaseRequest(BaseModel):
    student_ids: List[str] = Field(..., min_length=1)
    counselor_message: Optional[str] = Field(None, max_length=1500)


class BulkReportReleaseResponse(BaseModel):
    released_count: int
    released_student_ids: List[str]
    excluded: List[Dict[str, str]]


class AdminUserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=80)
    email: str = Field(..., min_length=5, max_length=160)
    full_name: str = Field(..., min_length=2, max_length=160)
    password: str = Field(..., min_length=4, max_length=128)
    role: Literal["student", "counselor", "admin"]
    section: Optional[str] = "Einstein"


class AdminUserPatch(BaseModel):
    full_name: Optional[str] = None
    username: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = Field(None, min_length=4, max_length=128)
    is_active: Optional[bool] = None
    role: Optional[Literal["student", "counselor", "admin"]] = None
    section: Optional[str] = None
