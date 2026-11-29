from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class AcademicRecordItem(BaseModel):
    subject_code: str
    subject_name: str
    academic_year: str = "2025-2026"
    q1: float = Field(..., ge=0, le=100)
    q2: float = Field(..., ge=0, le=100)
    q3: float = Field(..., ge=0, le=100)
    q4: float = Field(..., ge=0, le=100)
    final_grade: float = Field(..., ge=0, le=100)
    teacher: str = ""
    remarks: str = "Passed"


class AcademicRecordUpdateRequest(BaseModel):
    records: List[AcademicRecordItem] = Field(..., min_length=1, max_length=7)


class StudentProfileUpdateRequest(BaseModel):
    contact_number: Optional[str] = Field(None, min_length=7, max_length=40)
    guardian_name: Optional[str] = Field(None, min_length=2, max_length=160)
    guardian_contact: Optional[str] = Field(None, min_length=7, max_length=40)
    bio: Optional[str] = Field(None, max_length=400)


class PathwayPreferenceRequest(BaseModel):
    selected_pathway_ids: List[str] = Field(default_factory=list)
    primary_pathway_id: Optional[str] = None
    is_undecided: bool = False
    personal_reflection: str = Field(default="", max_length=600)


class PhysicalAthleticUpdateRequest(BaseModel):
    athletic_participation_level: int = Field(..., ge=0, le=3)
    physical_engagement_score: float = Field(..., ge=0, le=100)
    team_participation_score: Optional[float] = Field(None, ge=0, le=100)


class StudentDetailResponse(BaseModel):
    id: str
    student_number: str
    user_id: str
    full_name: str
    email: str
    grade_level: str
    section: str
    academic_year: str
    school: str
    adviser: str
    contact_number: str
    guardian_name: str
    guardian_contact: str
    bio: str
    is_test_bot: bool
    academic_gwa: float
    academic_balance_std: float
    lifecycle_status: str
    academics: List[AcademicRecordItem]
    pathway_preference: Optional[dict] = None
    physical_athletic_profile: Optional[dict] = None
    aptitude_completed: bool
    interest_completed: bool
    latest_aptitude_percentage: Optional[float] = None
    latest_top_strand: Optional[str] = None
    created_at: datetime
