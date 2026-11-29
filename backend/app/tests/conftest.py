"""Shared Pytest fixtures for StrandPath XAI backend & ML tests."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import create_app
from app.models import (
    AcademicRecord,
    AptitudeQuestion,
    InterestQuestion,
    PhysicalAthleticProfile,
    Student,
    User,
)
from app.services.question_bank_service import compute_text_hash


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db_session):
    app = create_app()

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app)


@pytest.fixture()
def seeded_env(db_session):
    admin = User(
        username="admin",
        email="admin@strandpath.edu.ph",
        full_name="Master Admin",
        password_hash=hash_password("admin123"),
        role="admin",
        avatar_initials="MA",
    )
    counselor = User(
        username="counselor",
        email="counselor@strandpath.edu.ph",
        full_name="Dr. Elena Cruz, RGC",
        password_hash=hash_password("counselor123"),
        role="counselor",
        avatar_initials="EC",
    )
    s1_user = User(
        username="maya.santos",
        email="maya@strandpath.edu.ph",
        full_name="Maya Santos",
        password_hash=hash_password("student123"),
        role="student",
        avatar_initials="MS",
    )
    s2_user = User(
        username="liam.reyes",
        email="liam@strandpath.edu.ph",
        full_name="Liam Reyes",
        password_hash=hash_password("student123"),
        role="student",
        avatar_initials="LR",
    )
    db_session.add_all([admin, counselor, s1_user, s2_user])
    db_session.flush()

    st1 = Student(
        student_number="G10-2026-0101",
        user_id=s1_user.id,
        assigned_counselor_id=counselor.id,
        section="Einstein",
    )
    st2 = Student(
        student_number="G10-2026-0102",
        user_id=s2_user.id,
        assigned_counselor_id=counselor.id,
        section="Newton",
    )
    db_session.add_all([st1, st2])
    db_session.flush()

    subjects = [
        ("math", "Mathematics", 95.0),
        ("science", "Science", 94.0),
        ("english", "English", 89.0),
        ("ict", "ICT", 93.0),
        ("filipino", "Filipino", 87.0),
        ("social_studies", "Social Studies", 88.0),
        ("tle_business", "TLE — Entrepreneurship and Applied Skills", 90.0),
    ]
    for code, name, g in subjects:
        db_session.add(
            AcademicRecord(
                student_id=st1.id,
                subject_code=code,
                subject_name=name,
                q1=g,
                q2=g,
                q3=g,
                q4=g,
                final_grade=g,
            )
        )
        db_session.add(
            AcademicRecord(
                student_id=st2.id,
                subject_code=code,
                subject_name=name,
                q1=82.0,
                q2=82.0,
                q3=82.0,
                q4=82.0,
                final_grade=82.0,
            )
        )

    db_session.add(
        PhysicalAthleticProfile(
            student_id=st1.id,
            athletic_participation_level=1,
            physical_engagement_score=45.0,
        )
    )
    db_session.add(
        PhysicalAthleticProfile(
            student_id=st2.id,
            athletic_participation_level=0,
            physical_engagement_score=30.0,
        )
    )

    # Seed 6 aptitude questions (1 per canonical domain) & 7 interest questions (1 per domain)
    for idx, dom in enumerate(["numerical", "logical", "verbal", "analytical", "scientific", "technical"], start=1):
        prompt = f"Sample {dom} reasoning question #{idx}?"
        db_session.add(
            AptitudeQuestion(
                question_code=f"APT-{idx:03d}",
                domain=dom,
                prompt=prompt,
                prompt_hash=compute_text_hash(prompt),
                option_a="Option A",
                option_b="Option B",
                option_c="Option C",
                option_d="Option D",
                correct_option="A",
                difficulty="medium",
                is_active=True,
            )
        )

    for idx, dom in enumerate(
        [
            "science_research",
            "technology_computing",
            "business_entrepreneurship",
            "social_helping",
            "communication_language",
            "creative_arts",
            "practical_handson",
        ],
        start=1,
    ):
        stmt = f"I enjoy activities related to {dom.replace('_', ' ')}."
        db_session.add(
            InterestQuestion(
                question_code=f"INT-{idx:03d}",
                domain=dom,
                statement=stmt,
                statement_hash=compute_text_hash(stmt),
                is_active=True,
            )
        )

    db_session.commit()
    return {
        "admin": admin,
        "counselor": counselor,
        "s1_user": s1_user,
        "s2_user": s2_user,
        "st1": st1,
        "st2": st2,
    }


def auth_headers(client: TestClient, identifier: str, password: str) -> dict:
    resp = client.post(
        "/api/v1/auth/login",
        json={"identifier": identifier, "password": password},
    )
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
