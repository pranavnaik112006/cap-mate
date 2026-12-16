import os
from pathlib import Path
from pydantic_settings import BaseSettings

BASE_DIR = Path(__file__).resolve().parent.parent.parent

class Settings(BaseSettings):
    PROJECT_NAME: str = "CAP Mate"
    TAGLINE: str = "Your Smart Companion for CAP Admissions"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "cap-mate-super-secure-production-secret-key-2026-mht-cet")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 12 # 12 hours

    # Initial Administrator Provisioning credentials (from requirements)
    INITIAL_ADMIN_USER_ID: str = os.getenv("INITIAL_ADMIN_USER_ID", "9322092791")
    INITIAL_ADMIN_PASSWORD: str = os.getenv("INITIAL_ADMIN_PASSWORD", "11042006")

    # Firebase Configuration (Optional - dual engine: uses Firestore when configured, or local persistent store)
    FIREBASE_PROJECT_ID: str = os.getenv("FIREBASE_PROJECT_ID", "")
    FIREBASE_CREDENTIALS_PATH: str = os.getenv("FIREBASE_CREDENTIALS_PATH", "")

    # Storage directory for local persistent data & datasets
    DATA_DIR: Path = BASE_DIR / "data"

    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
settings.DATA_DIR.mkdir(parents=True, exist_ok=True)
