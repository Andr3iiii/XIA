from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "StrandPath XAI API"
    APP_ENV: str = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    JWT_SECRET_KEY: str = "dev-only-override-in-env-strandpath-xai-secret-key-2026"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    DEFAULT_ADMIN_USERNAME: str = "admin"
    DEFAULT_ADMIN_EMAIL: str = "admin@unc.edu.ph"
    DEFAULT_ADMIN_PASSWORD: str = "admin123"
    DEFAULT_ADMIN_FULL_NAME: str = "System Administrator"

    DATABASE_URL: str = "sqlite:///./strandpath_dev.db"

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        if isinstance(value, str):
            if value.startswith("postgres://"):
                return value.replace("postgres://", "postgresql+psycopg2://", 1)
            if value.startswith("postgresql://") and "+psycopg2" not in value:
                return value.replace("postgresql://", "postgresql+psycopg2://", 1)
        return value

    ML_ARTIFACTS_DIR: str = str(Path(__file__).resolve().parents[2] / "ml_artifacts")
    ML_MODEL_FILENAME: str = "random_forest.joblib"
    ML_METADATA_FILENAME: str = "model_metadata.json"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def ml_model_path(self) -> Path:
        return Path(self.ML_ARTIFACTS_DIR) / self.ML_MODEL_FILENAME

    @property
    def ml_metadata_path(self) -> Path:
        return Path(self.ML_ARTIFACTS_DIR) / self.ML_METADATA_FILENAME


@lru_cache
def get_settings() -> Settings:
    return Settings()
