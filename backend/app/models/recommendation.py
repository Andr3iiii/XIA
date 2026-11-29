from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.user import new_uuid, utcnow


class Recommendation(Base):
    """Versioned recommendation snapshot tied to specific immutable assessment attempts."""

    __tablename__ = "recommendations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(String(36), ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    aptitude_attempt_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("aptitude_attempts.id", ondelete="SET NULL"), nullable=True)
    interest_attempt_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("interest_attempts.id", ondelete="SET NULL"), nullable=True)
    lifecycle_status: Mapped[str] = mapped_column(String(32), default="recommendation_generated", index=True, nullable=False)
    model_version: Mapped[str] = mapped_column(String(64), nullable=False)
    explanation_source: Mapped[str] = mapped_column(String(40), nullable=False)  # shap_tree_explainer | simulated_demo_rule
    top_strand: Mapped[str] = mapped_column(String(40), nullable=False)
    academic_gwa: Mapped[float] = mapped_column(Float, nullable=False)
    academic_balance_std: Mapped[float] = mapped_column(Float, nullable=False)
    feature_vector_snapshot: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    reviewed_by_counselor_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    strand_scores = relationship("RecommendationStrandScore", back_populates="recommendation", cascade="all, delete-orphan")
    explanations = relationship("ShapExplanation", back_populates="recommendation", cascade="all, delete-orphan")


class RecommendationStrandScore(Base):
    __tablename__ = "recommendation_strand_scores"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    recommendation_id: Mapped[str] = mapped_column(String(36), ForeignKey("recommendations.id", ondelete="CASCADE"), index=True, nullable=False)
    strand_code: Mapped[str] = mapped_column(String(24), nullable=False)
    strand_name: Mapped[str] = mapped_column(String(120), nullable=False)
    rank: Mapped[int] = mapped_column(Integer, nullable=False)  # 1..7
    model_score: Mapped[float] = mapped_column(Float, nullable=False)  # 0..1
    score_label: Mapped[str] = mapped_column(String(120), nullable=False)
    base_value: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    summary_explanation: Mapped[str] = mapped_column(Text, nullable=False)

    recommendation = relationship("Recommendation", back_populates="strand_scores")


class ShapExplanation(Base):
    __tablename__ = "shap_explanations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    recommendation_id: Mapped[str] = mapped_column(String(36), ForeignKey("recommendations.id", ondelete="CASCADE"), index=True, nullable=False)
    strand_code: Mapped[str] = mapped_column(String(24), index=True, nullable=False)
    feature_key: Mapped[str] = mapped_column(String(64), nullable=False)
    feature_name: Mapped[str] = mapped_column(String(120), nullable=False)
    feature_value: Mapped[str] = mapped_column(String(64), nullable=False)
    numeric_value: Mapped[float] = mapped_column(Float, nullable=False)
    shap_value: Mapped[float] = mapped_column(Float, nullable=False)
    importance: Mapped[float] = mapped_column(Float, nullable=False)
    direction: Mapped[str] = mapped_column(String(16), nullable=False)  # positive | negative | negligible
    human_readable_explanation: Mapped[str] = mapped_column(Text, nullable=False)

    recommendation = relationship("Recommendation", back_populates="explanations")


class CounselingNote(Base):
    __tablename__ = "counseling_notes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(String(36), ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    counselor_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    counselor_name: Mapped[str] = mapped_column(String(160), nullable=False)
    consultation_status: Mapped[str] = mapped_column(String(32), default="completed", nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    discussed_strands: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    follow_up_date: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    visible_to_student: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class RecommendationReport(Base):
    """Official Counselor-Approved Strand Recommendation Report."""

    __tablename__ = "recommendation_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    student_id: Mapped[str] = mapped_column(String(36), ForeignKey("students.id", ondelete="CASCADE"), index=True, nullable=False)
    recommendation_id: Mapped[str] = mapped_column(String(36), ForeignKey("recommendations.id", ondelete="CASCADE"), nullable=False)
    released_by_counselor_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    released_by_name: Mapped[str] = mapped_column(String(160), nullable=False)
    counselor_message: Mapped[str] = mapped_column(Text, nullable=False)
    report_payload: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    released_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    report_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("recommendation_reports.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    payload: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class SystemSetting(Base):
    __tablename__ = "system_settings"

    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    value: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
