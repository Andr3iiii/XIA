"""Master Admin Question Bank CRUD & 100-Item CSV/Excel Bulk Import Endpoints."""

from typing import List

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.core.database import get_db
from app.models.assessment import AptitudeQuestion, InterestQuestion
from app.models.user import User
from app.schemas.assessment import (
    AptitudeQuestionCreate,
    AptitudeQuestionOut,
    BulkImportResult,
    InterestQuestionCreate,
    InterestQuestionOut,
)
from app.services.question_bank_service import compute_text_hash, parse_and_import_aptitude_file
from app.services.student_service import record_audit_log

router = APIRouter(prefix="/questions", tags=["Question Banks"])


@router.get("/aptitude", response_model=List[AptitudeQuestionOut])
def list_aptitude_questions(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return db.query(AptitudeQuestion).order_by(AptitudeQuestion.question_code.asc()).all()


@router.post("/aptitude", response_model=AptitudeQuestionOut, status_code=status.HTTP_201_CREATED)
def create_aptitude_question(
    payload: AptitudeQuestionCreate,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    p_hash = compute_text_hash(payload.prompt)
    if db.query(AptitudeQuestion).filter(AptitudeQuestion.prompt_hash == p_hash).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Duplicate question prompt exists.")
    code = payload.question_code or f"APT-{db.query(AptitudeQuestion).count() + 1:04d}"
    q = AptitudeQuestion(
        question_code=code,
        domain=payload.domain,
        prompt=payload.prompt,
        prompt_hash=p_hash,
        option_a=payload.option_a,
        option_b=payload.option_b,
        option_c=payload.option_c,
        option_d=payload.option_d,
        correct_option=payload.correct_option,
        difficulty=payload.difficulty,
        is_active=payload.is_active,
    )
    db.add(q)
    db.commit()
    db.refresh(q)
    return q


@router.delete("/aptitude/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_aptitude_question(
    question_id: str,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    q = db.query(AptitudeQuestion).filter(AptitudeQuestion.id == question_id).first()
    if q is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")
    db.delete(q)
    db.commit()


@router.post("/aptitude/import", response_model=BulkImportResult)
async def import_aptitude_file(
    file: UploadFile = File(...),
    mode: str = Form("append"),
    dry_run: bool = Form(False),
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    content = await file.read()
    try:
        result = parse_and_import_aptitude_file(
            db=db,
            filename=file.filename or "upload.csv",
            content=content,
            mode=mode,
            uploaded_by_user_id=current_user.id,
            dry_run=dry_run,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    if not dry_run:
        record_audit_log(
            db,
            actor=current_user,
            category="admin",
            activity="Aptitude question bank uploaded",
            details=f"Imported {result['imported_rows']}/{result['total_rows']} items ({mode} mode) from {result['filename']}.",
        )
    return result


@router.get("/interest", response_model=List[InterestQuestionOut])
def list_interest_questions(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return db.query(InterestQuestion).order_by(InterestQuestion.question_code.asc()).all()


@router.post("/interest", response_model=InterestQuestionOut, status_code=status.HTTP_201_CREATED)
def create_interest_question(
    payload: InterestQuestionCreate,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    s_hash = compute_text_hash(payload.statement)
    if db.query(InterestQuestion).filter(InterestQuestion.statement_hash == s_hash).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Duplicate interest statement exists.")
    code = payload.question_code or f"INT-{db.query(InterestQuestion).count() + 1:04d}"
    q = InterestQuestion(
        question_code=code,
        domain=payload.domain,
        subscale=payload.subscale,
        statement=payload.statement,
        statement_hash=s_hash,
        is_active=payload.is_active,
    )
    db.add(q)
    db.commit()
    db.refresh(q)
    return q


@router.delete("/interest/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_interest_question(
    question_id: str,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    q = db.query(InterestQuestion).filter(InterestQuestion.id == question_id).first()
    if q is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interest question not found.")
    db.delete(q)
    db.commit()
