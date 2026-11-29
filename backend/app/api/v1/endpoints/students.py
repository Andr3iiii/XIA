"""Student Profile, Read-Only Academic Records, Pathway Preferences & Athletic Context Endpoints."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_authorized_student, require_roles
from app.core.database import get_db
from app.models.student import AcademicRecord, PathwayPreference, PhysicalAthleticProfile, Student
from app.models.user import User
from app.schemas.student import (
    AcademicRecordItem,
    AcademicRecordUpdateRequest,
    PathwayPreferenceRequest,
    PhysicalAthleticUpdateRequest,
    StudentDetailResponse,
    StudentProfileUpdateRequest,
)
from app.services.student_service import record_audit_log, serialize_student_detail

router = APIRouter(prefix="/students", tags=["Students & Academic Records"])


def _get_own_student(db: Session, current_user: User) -> Student:
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")
    return student


@router.get("/me", response_model=StudentDetailResponse)
def get_my_profile(
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _get_own_student(db, current_user)
    return serialize_student_detail(db, student)


@router.patch("/me/profile", response_model=StudentDetailResponse)
def update_my_profile(
    payload: StudentProfileUpdateRequest,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = _get_own_student(db, current_user)
    if payload.contact_number is not None:
        student.contact_number = payload.contact_number
    if payload.guardian_name is not None:
        student.guardian_name = payload.guardian_name
    if payload.guardian_contact is not None:
        student.guardian_contact = payload.guardian_contact
    if payload.bio is not None:
        student.bio = payload.bio
    db.commit()
    db.refresh(student)
    return serialize_student_detail(db, student)


@router.get("/me/academic-records", response_model=List[AcademicRecordItem])
def get_my_academic_records(
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    """Official Grade 10 academic records are strictly read-only for students."""
    student = _get_own_student(db, current_user)
    return [
        AcademicRecordItem(
            subject_code=a.subject_code,
            subject_name=a.subject_name,
            academic_year=a.academic_year,
            q1=a.q1,
            q2=a.q2,
            q3=a.q3,
            q4=a.q4,
            final_grade=a.final_grade,
            teacher=a.teacher,
            remarks=a.remarks,
        )
        for a in student.academic_records
    ]


@router.put("/me/pathways")
def update_my_pathways(
    payload: PathwayPreferenceRequest,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    """Save counselor-reference pathway preferences (strictly excluded from Random Forest inputs)."""
    student = _get_own_student(db, current_user)
    pref = student.pathway_preference
    if pref is None:
        pref = PathwayPreference(student_id=student.id)
        db.add(pref)

    pref.is_undecided = payload.is_undecided
    pref.selected_pathway_ids = [] if payload.is_undecided else payload.selected_pathway_ids
    pref.primary_pathway_id = None if payload.is_undecided else payload.primary_pathway_id
    pref.personal_reflection = payload.personal_reflection
    db.commit()

    record_audit_log(
        db,
        actor=current_user,
        category="assessment",
        activity="Pathway preferences updated",
        details="Student updated counselor-reference pathway preferences (excluded from ML inputs).",
    )
    return {"status": "saved", "is_undecided": pref.is_undecided}


@router.put("/me/athletic-context")
def update_my_athletic_context(
    payload: PhysicalAthleticUpdateRequest,
    current_user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    """Save consented physical & athletic engagement context."""
    student = _get_own_student(db, current_user)
    prof = student.physical_athletic_profile
    if prof is None:
        prof = PhysicalAthleticProfile(student_id=student.id)
        db.add(prof)
    prof.athletic_participation_level = payload.athletic_participation_level
    prof.physical_engagement_score = payload.physical_engagement_score
    prof.team_participation_score = payload.team_participation_score
    db.commit()
    return {"status": "saved"}


@router.get("", response_model=List[StudentDetailResponse])
def list_students(
    include_bots: bool = True,
    current_user: User = Depends(require_roles("counselor", "admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Student)
    if current_user.role == "counselor":
        query = query.filter(
            (Student.assigned_counselor_id == current_user.id)
            | (Student.assigned_counselor_id.is_(None))
        )
    if not include_bots:
        query = query.filter(Student.is_test_bot.is_(False))
    return [serialize_student_detail(db, s) for s in query.order_by(Student.student_number.asc()).all()]


@router.get("/{student_id}", response_model=StudentDetailResponse)
def get_student_detail(
    student_id: str,
    current_user: User = Depends(require_roles("student", "counselor", "admin")),
    db: Session = Depends(get_db),
):
    student = get_authorized_student(student_id, current_user, db)
    return serialize_student_detail(db, student)


@router.get("/{student_id}/academic-records", response_model=List[AcademicRecordItem])
def get_student_academic_records(
    student_id: str,
    current_user: User = Depends(require_roles("student", "counselor", "admin")),
    db: Session = Depends(get_db),
):
    student = get_authorized_student(student_id, current_user, db)
    return [
        AcademicRecordItem(
            subject_code=a.subject_code,
            subject_name=a.subject_name,
            academic_year=a.academic_year,
            q1=a.q1,
            q2=a.q2,
            q3=a.q3,
            q4=a.q4,
            final_grade=a.final_grade,
            teacher=a.teacher,
            remarks=a.remarks,
        )
        for a in student.academic_records
    ]


@router.put("/{student_id}/academic-records")
def admin_update_academic_records(
    student_id: str,
    payload: AcademicRecordUpdateRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    """Only Master Administrators / Registrar sync may modify official subject grades."""
    student = get_authorized_student(student_id, current_user, db)
    db.query(AcademicRecord).filter(AcademicRecord.student_id == student.id).delete()
    for item in payload.records:
        db.add(AcademicRecord(student_id=student.id, **item.model_dump()))
    db.commit()
    record_audit_log(
        db,
        actor=current_user,
        category="admin",
        activity="Official academic records updated",
        details=f"Updated {len(payload.records)} official subject grade(s) for {student.student_number}.",
    )
    return {"status": "updated", "count": len(payload.records)}
