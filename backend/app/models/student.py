from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.user import new_uuid, utcnow


class Student(Base):
    __tablename__ = "students"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_number: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    assigned_counselor_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True
    )
    grade_level: Mapped[str] = mapped_column(String(24), default="Grade 10", nullable=False)
    section: Mapped[str] = mapped_column(String(64), default="Einstein", nullable=False)
    academic_year: Mapped[str] = mapped_column(String(24), default="2025-2026", nullable=False)
    school: Mapped[str] = mapped_column(String(160), default="San Isidro National High School", nullable=False)
    adviser: Mapped[str] = mapped_column(String(120), default="Ms. Clarissa Mendoza", nullable=False)
    contact_number: Mapped[str] = mapped_column(String(40), default="", nullable=False)
    guardian_name: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    guardian_contact: Mapped[str] = mapped_column(String(40), default="", nullable=False)
    bio: Mapped[str] = mapped_column(Text, default="", nullable=False)
    is_test_bot: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="student_profile", foreign_keys=[user_id])
    academic_records = relationship("AcademicRecord", back_populates="student", cascade="all, delete-orphan")
    pathway_preference = relationship("PathwayPreference", back_populates="student", uselist=False, cascade="all, delete-orphan")
    physical_athletic_profile = relationship(
        "PhysicalAthleticProfile", back_populates="student", uselist=False, cascade="all, delete-orphan"
    )


class AcademicRecord(Base):
    """Official Grade 10 subject grades (0-100). Strictly read-only for students."""

    __tablename__ = "academic_records"
    __table_args__ = (UniqueConstraint("student_id", "subject_code", "academic_year", name="uq_student_subject_year"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(String(36), ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    subject_code: Mapped[str] = mapped_column(String(32), nullable=False)
    subject_name: Mapped[str] = mapped_column(String(120), nullable=False)
    academic_year: Mapped[str] = mapped_column(String(24), default="2025-2026", nullable=False)
    q1: Mapped[float] = mapped_column(Float, nullable=False)
    q2: Mapped[float] = mapped_column(Float, nullable=False)
    q3: Mapped[float] = mapped_column(Float, nullable=False)
    q4: Mapped[float] = mapped_column(Float, nullable=False)
    final_grade: Mapped[float] = mapped_column(Float, nullable=False)
    teacher: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    remarks: Mapped[str] = mapped_column(String(40), default="Passed", nullable=False)

    student = relationship("Student", back_populates="academic_records")


class PathwayPreference(Base):
    """
    Student college & career pathway preferences.
    ANTI-LEAKAGE RULE: Counselor reference only. NEVER passed into ML feature vectors.
    """

    __tablename__ = "pathway_preferences"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(String(36), ForeignKey("students.id", ondelete="CASCADE"), unique=True, nullable=False)
    selected_pathway_ids: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    primary_pathway_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    is_undecided: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    personal_reflection: Mapped[str] = mapped_column(Text, default="", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    student = relationship("Student", back_populates="pathway_preference")


class PhysicalAthleticProfile(Base):
    """Consented physical & athletic engagement context for the Sports strand."""

    __tablename__ = "physical_athletic_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(String(36), ForeignKey("students.id", ondelete="CASCADE"), unique=True, nullable=False)
    athletic_participation_level: Mapped[int] = mapped_column(Integer, default=0, nullable=False)  # 0..3
    physical_engagement_score: Mapped[float] = mapped_column(Float, default=35.0, nullable=False)  # 0..100
    pe_performance_grade: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # Optional 0..100
    team_participation_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # Optional 0..100
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    student = relationship("Student", back_populates="physical_athletic_profile")
