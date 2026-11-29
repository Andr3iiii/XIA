"""Question Bank Management & CSV/Excel Bulk Upload Validation Service."""

import csv
import hashlib
import io
from typing import Dict, List, Tuple

import openpyxl
from sqlalchemy.orm import Session

from app.core.permissions import CANONICAL_APTITUDE_DOMAINS
from app.models.assessment import AptitudeQuestion, QuestionImportBatch

DOMAIN_ALIASES = {
    "numerical": "numerical",
    "numerical reasoning": "numerical",
    "numerical aptitude": "numerical",
    "logical": "logical",
    "logical reasoning": "logical",
    "verbal": "verbal",
    "verbal reasoning": "verbal",
    "verbal aptitude": "verbal",
    "analytical": "analytical",
    "analytical reasoning": "analytical",
    "scientific": "scientific",
    "scientific reasoning": "scientific",
    "scientific aptitude": "scientific",
    "technical": "technical",
    "technical aptitude": "technical",
    "technical reasoning": "technical",
}


def compute_text_hash(text: str) -> str:
    normalized = " ".join(text.strip().lower().split())
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def _normalize_header(h: str) -> str:
    return "".join(ch for ch in str(h or "").strip().lower() if ch.isalnum())


def _extract_rows_from_bytes(filename: str, content: bytes) -> List[Dict[str, str]]:
    lower = filename.lower()
    if lower.endswith(".csv"):
        text = content.decode("utf-8-sig", errors="replace")
        reader = csv.DictReader(io.StringIO(text))
        return [{_normalize_header(k): str(v or "").strip() for k, v in row.items() if k} for row in reader]

    if lower.endswith(".xlsx") or lower.endswith(".xls"):
        wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True, data_only=True)
        ws = wb.active
        rows_iter = ws.iter_rows(values_only=True)
        try:
            headers = [_normalize_header(c) for c in next(rows_iter)]
        except StopIteration:
            return []
        result = []
        for row in rows_iter:
            if not any(cell is not None and str(cell).strip() for cell in row):
                continue
            item = {headers[i]: str(row[i] or "").strip() for i in range(min(len(headers), len(row))) if headers[i]}
            result.append(item)
        return result

    raise ValueError("Unsupported file format. Please upload .csv, .xlsx, or .xls.")


def _pick(row: Dict[str, str], keys: List[str]) -> str:
    for k in keys:
        if k in row and row[k]:
            return row[k]
    return ""


def parse_and_import_aptitude_file(
    db: Session,
    filename: str,
    content: bytes,
    mode: str,
    uploaded_by_user_id: str | None,
    dry_run: bool = False,
) -> dict:
    """
    Validate and import aptitude questions from CSV or Excel.
    Checks required columns, canonical domain, non-empty prompt, 4 distinct options,
    valid A-D answer key, and duplicate prompt/code detection.
    """
    if mode not in {"append", "replace"}:
        raise ValueError("Import mode must be 'append' or 'replace'.")

    raw_rows = _extract_rows_from_bytes(filename, content)
    errors: List[Dict[str, object]] = []
    valid_records: List[dict] = []

    existing_hashes: set[str] = set()
    existing_codes: set[str] = set()
    if mode == "append":
        for q in db.query(AptitudeQuestion).all():
            existing_hashes.add(q.prompt_hash)
            existing_codes.add(q.question_code.lower())

    seen_hashes: set[str] = set()
    seen_codes: set[str] = set()
    domain_dist: Dict[str, int] = {d: 0 for d in CANONICAL_APTITUDE_DOMAINS}

    for idx, row in enumerate(raw_rows, start=2):
        raw_domain = _pick(row, ["aptitudedomain", "domain", "category"])
        prompt = _pick(row, ["questionprompt", "questiontext", "question", "prompt"])
        opt_a = _pick(row, ["choicea", "optiona", "a"])
        opt_b = _pick(row, ["choiceb", "optionb", "b"])
        opt_c = _pick(row, ["choicec", "optionc", "c"])
        opt_d = _pick(row, ["choiced", "optiond", "d"])
        correct = _pick(row, ["correctanswer", "correctoption", "answer", "key"]).upper()
        difficulty = (_pick(row, ["difficulty", "level"]) or "medium").lower()
        code = _pick(row, ["questionid", "questioncode", "id", "code"]) or f"APT-IMP-{idx:04d}"

        domain = DOMAIN_ALIASES.get(raw_domain.strip().lower())
        if not domain:
            errors.append({"row_number": idx, "message": f"Invalid aptitude domain '{raw_domain}'."})
            continue
        if len(prompt) < 5:
            errors.append({"row_number": idx, "message": "Question prompt is empty or too short."})
            continue
        options = [opt_a, opt_b, opt_c, opt_d]
        if any(not o for o in options):
            errors.append({"row_number": idx, "message": "All four answer choices (A-D) are required."})
            continue
        if len({o.lower() for o in options}) < 4:
            errors.append({"row_number": idx, "message": "Answer choices A-D must be distinct."})
            continue
        if correct not in {"A", "B", "C", "D"}:
            errors.append({"row_number": idx, "message": f"Invalid correct answer '{correct}'; expected A, B, C, or D."})
            continue
        if difficulty not in {"easy", "medium", "hard"}:
            difficulty = "medium"

        p_hash = compute_text_hash(prompt)
        if p_hash in seen_hashes or p_hash in existing_hashes:
            errors.append({"row_number": idx, "message": "Duplicate question prompt detected."})
            continue
        if code.lower() in seen_codes or code.lower() in existing_codes:
            errors.append({"row_number": idx, "message": f"Duplicate question code '{code}' detected."})
            continue

        seen_hashes.add(p_hash)
        seen_codes.add(code.lower())
        domain_dist[domain] += 1
        valid_records.append(
            {
                "question_code": code,
                "domain": domain,
                "prompt": prompt,
                "prompt_hash": p_hash,
                "option_a": opt_a,
                "option_b": opt_b,
                "option_c": opt_c,
                "option_d": opt_d,
                "correct_option": correct,
                "difficulty": difficulty,
            }
        )

    if not dry_run and valid_records:
        if mode == "replace":
            db.query(AptitudeQuestion).delete()
            db.flush()
        for rec in valid_records:
            db.add(AptitudeQuestion(**rec, is_active=True))

        db.add(
            QuestionImportBatch(
                bank_type="aptitude",
                mode=mode,
                filename=filename,
                uploaded_by_user_id=uploaded_by_user_id,
                total_rows=len(raw_rows),
                imported_rows=len(valid_records),
                rejected_rows=len(errors),
                domain_distribution=domain_dist,
            )
        )
        db.commit()

    return {
        "bank_type": "aptitude",
        "mode": mode,
        "filename": filename,
        "total_rows": len(raw_rows),
        "imported_rows": len(valid_records),
        "rejected_rows": len(errors),
        "domain_distribution": domain_dist,
        "errors": errors,
    }
