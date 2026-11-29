"""
Thin FastAPI Application Bootstrap for StrandPath XAI.

Structure Rule #1: Never place business logic, ML code, or DB queries inside main.py.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.ml.model_loader import get_model_status


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.APP_NAME,
        version="1.0.0",
        description=(
            "Explainable AI-Based Aptitude-Interest Profiling and Decision Support System "
            "for Senior High School Strand Recommendation Among Grade 10 Students."
        ),
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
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
