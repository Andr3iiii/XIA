from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.user import new_uuid, utcnow


class AptitudeQuestion(Base):
    __tablename__ = "aptitude_questions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    question_code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    domain: Mapped[str] = mapped_column(String(32), index=True, nullable=False)  # numerical|logical|verbal|analytical|scientific|technical
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    prompt_hash: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    option_a: Mapped[str] = mapped_column(Text, nullable=False)
    option_b: Mapped[str] = mapped_column(Text, nullable=False)
    option_c: Mapped[str] = mapped_column(Text, nullable=False)
    option_d: Mapped[str] = mapped_column(Text, nullable=False)
    correct_option: Mapped[str] = mapped_column(String(1), nullable=False)  # A|B|C|D
    difficulty: Mapped[str] = mapped_column(String(16), default="medium", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class InterestQuestion(Base):
    __tablename__ = "interest_questions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    question_code: Mapped[str] = mapped_column(String(40), unique=True, index=True, nullable=False)
    domain: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    subscale: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)  # documented optional subscale
    statement: Mapped[str] = mapped_column(Text, nullable=False)
    statement_hash: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class QuestionImportBatch(Base):
    __tablename__ = "question_import_batches"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    bank_type: Mapped[str] = mapped_column(String(24), nullable=False)  # aptitude | interest
    mode: Mapped[str] = mapped_column(String(16), nullable=False)  # append | replace
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    uploaded_by_user_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    total_rows: Mapped[int] = mapped_column(Integer, nullable=False)
    imported_rows: Mapped[int] = mapped_column(Integer, nullable=False)
    rejected_rows: Mapped[int] = mapped_column(Integer, nullable=False)
    domain_distribution: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class AptitudeAttempt(Base):
    """Immutable assessment attempt log. Retakes insert a new row without overwriting prior attempts."""

    __tablename__ = "aptitude_attempts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(String(36), ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    attempt_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="in_progress", nullable=False)  # in_progress | submitted
    current_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    raw_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    overall_percentage: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    domain_scores: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    submitted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    responses = relationship("AptitudeResponse", back_populates="attempt", cascade="all, delete-orphan")


class AptitudeResponse(Base):
    __tablename__ = "aptitude_responses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    attempt_id: Mapped[str] = mapped_column(String(36), ForeignKey("aptitude_attempts.id", ondelete="CASCADE"), index=True, nullable=False)
    question_id: Mapped[str] = mapped_column(String(36), ForeignKey("aptitude_questions.id", ondelete="CASCADE"), nullable=False)
    selected_option: Mapped[str] = mapped_column(String(1), nullable=False)
    is_correct: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    attempt = relationship("AptitudeAttempt", back_populates="responses")


class InterestAttempt(Base):
    """Independent Career Interest Assessment attempt log."""

    __tablename__ = "interest_attempts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(String(36), ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    attempt_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="in_progress", nullable=False)  # in_progress | submitted
    current_page: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    domain_scores: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    subscale_scores: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    submitted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    responses = relationship("InterestResponse", back_populates="attempt", cascade="all, delete-orphan")


class InterestResponse(Base):
    __tablename__ = "interest_responses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    attempt_id: Mapped[str] = mapped_column(String(36), ForeignKey("interest_attempts.id", ondelete="CASCADE"), index=True, nullable=False)
    question_id: Mapped[str] = mapped_column(String(36), ForeignKey("interest_questions.id", ondelete="CASCADE"), nullable=False)
    likert_value: Mapped[int] = mapped_column(Integer, nullable=False)  # 1..5

    attempt = relationship("InterestAttempt", back_populates="responses")
