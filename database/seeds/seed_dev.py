"""Non-production development & QA seed script (includes 10 functional tester bots)."""

from pathlib import Path
import sys

ROOT_BACKEND = Path(__file__).resolve().parents[2] / "backend"
if str(ROOT_BACKEND) not in sys.path:
    sys.path.insert(0, str(ROOT_BACKEND))

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models import (
    AcademicRecord,
    InterestQuestion,
    PhysicalAthleticProfile,
    Student,
    User,
)
from app.services.question_bank_service import compute_text_hash

SUBJECTS = [
    ("math", "Mathematics"),
    ("science", "Science"),
    ("english", "English"),
    ("ict", "ICT"),
    ("filipino", "Filipino"),
    ("social_studies", "Social Studies"),
    ("tle_business", "TLE — Entrepreneurship and Applied Skills"),
]

SAMPLE_INTEREST_STATEMENTS = [
    ("INT-001", "science_research", None, "Conduct laboratory experiments to test scientific hypotheses."),
    ("INT-002", "technology_computing", None, "Build, configure, or troubleshoot computer software and networks."),
    ("INT-003", "business_entrepreneurship", None, "Plan budgets, manage finances, or launch a small business venture."),
    ("INT-004", "social_helping", "teamwork_coaching", "Mentor peers, organize team activities, or support community programs."),
    ("INT-005", "communication_language", "comm_storytelling", "Write persuasive essays, debate current issues, or present stories."),
    ("INT-006", "creative_arts", "creative_craft", "Design digital graphics, illustrations, or visual media projects."),
    ("INT-007", "practical_handson", "practical_kinesthetic", "Work actively with tools, prototypes, or physical field training."),
]


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).filter(User.username == "admin").first():
            print("Seed already present.")
            return

        admin = User(
            username="admin",
            email="admin@strandpath.edu.ph",
            full_name="Master Administrator",
            password_hash=hash_password("admin123"),
            role="admin",
            avatar_initials="MA",
        )
        counselor = User(
            username="counselor",
            email="elena.cruz@strandpath.edu.ph",
            full_name="Dr. Elena Cruz, RGC",
            password_hash=hash_password("counselor123"),
            role="counselor",
            avatar_initials="EC",
        )
        db.add_all([admin, counselor])
        db.flush()

        # 10 Functional QA Tester Bots (strictly is_test_bot=True — NEVER ML training data)
        bot_names = [
            "Marco Cruz", "Andrea Santos", "Joshua Reyes", "Camille Mendoza", "Daniel Bautista",
            "Patricia Villanueva", "Kevin Ramos", "Sophia Aquino", "Miguel Torres", "Hannah Flores",
        ]
        for idx, full_name in enumerate(bot_names, start=1):
            uname = f"bot{idx}.demobot"
            u = User(
                username=uname,
                email=f"{uname}@strandpath.edu.ph",
                full_name=full_name,
                password_hash=hash_password("bot123"),
                role="student",
                is_test_bot=True,
                avatar_initials=f"B{idx}",
            )
            db.add(u)
            db.flush()
            st = Student(
                student_number=f"G10-2026-BOT{idx:02d}",
                user_id=u.id,
                assigned_counselor_id=counselor.id,
                section="QA-Bots",
                is_test_bot=True,
            )
            db.add(st)
            db.flush()
            for code, name in SUBJECTS:
                grade = float(80 + ((idx * 3 + len(code)) % 15))
                db.add(
                    AcademicRecord(
                        student_id=st.id,
                        subject_code=code,
                        subject_name=name,
                        q1=grade,
                        q2=grade,
                        q3=grade,
                        q4=grade,
                        final_grade=grade,
                    )
                )
            db.add(
                PhysicalAthleticProfile(
                    student_id=st.id,
                    athletic_participation_level=idx % 4,
                    physical_engagement_score=float(30 + (idx * 7) % 65),
                )
            )

        # Edge-case Blank / Undecided QA bot (botidiot.demo / bot123)
        idiot_u = User(
            username="botidiot.demo",
            email="botidiot@strandpath.demo",
            full_name="Kyle Soriano",
            password_hash=hash_password("bot123"),
            role="student",
            is_test_bot=True,
            avatar_initials="KS",
        )
        db.add(idiot_u)
        db.flush()
        idiot_st = Student(
            student_number="G10-2026-B011",
            user_id=idiot_u.id,
            assigned_counselor_id=counselor.id,
            section="Rizal",
            contact_number="",
            guardian_name="",
            guardian_contact="",
            bio="",
            is_test_bot=True,
        )
        db.add(idiot_st)
        db.flush()
        for code, name in SUBJECTS:
            db.add(
                AcademicRecord(
                    student_id=idiot_st.id,
                    subject_code=code,
                    subject_name=name,
                    q1=75.0,
                    q2=76.0,
                    q3=75.0,
                    q4=76.0,
                    final_grade=75.5,
                )
            )

        for code, domain, sub, text in SAMPLE_INTEREST_STATEMENTS:
            db.add(
                InterestQuestion(
                    question_code=code,
                    domain=domain,
                    subscale=sub,
                    statement=text,
                    statement_hash=compute_text_hash(text),
                    is_active=True,
                )
            )

        db.commit()
        print("Seeded admin, counselor, 10 QA tester bots, and baseline interest statements.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
