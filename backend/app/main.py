"""
Thin FastAPI Application Bootstrap for StrandPath XAI.

Structure Rule #1: Never place business logic, ML code, or DB queries inside main.py.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.ml.model_loader import get_model_status
from app.models.user import User


def _ensure_default_master_admin() -> None:
    """Provision the single default Master Admin account in PostgreSQL on first boot."""
    settings = get_settings()
    db = SessionLocal()
    try:
        has_admin = db.query(User).filter(User.role == "admin").first()
        if has_admin is None:
            db.add(
                User(
                    username=settings.DEFAULT_ADMIN_USERNAME.strip().lower(),
                    email=settings.DEFAULT_ADMIN_EMAIL.strip().lower(),
                    full_name=settings.DEFAULT_ADMIN_FULL_NAME,
                    password_hash=hash_password(settings.DEFAULT_ADMIN_PASSWORD),
                    role="admin",
                    avatar_initials="SA",
                    is_active=True,
                )
            )
            db.commit()
    except Exception:
        # Tables may not exist yet during unit test harness before metadata.create_all
        db.rollback()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _ensure_default_master_admin()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.APP_NAME,
        version="1.0.0",
        lifespan=lifespan,
        description=(
            "Explainable AI-Based Aptitude-Interest Profiling and Decision Support System "
            "for Senior High School Strand Recommendation Among Grade 10 Students."
        ),
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=r"https://xia.*\.vercel\.app",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    @app.get("/health", tags=["Health"])
    def health_check():
        is_prod_ml, ml_info = get_model_status()
        return {
            "status": "ok",
            "service": settings.APP_NAME,
            "production_ml_loaded": is_prod_ml,
            "ml_mode": ml_info["status"],
        }

    return app


app = create_app()
