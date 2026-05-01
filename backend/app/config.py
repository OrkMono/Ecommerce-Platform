# config.py
# Central place for environment-driven application settings.

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import dotenv_values


ENV_PATH = Path(__file__).resolve().parents[1] / ".env"


class Settings(BaseSettings):
    database_url: str = "postgresql://postgres:password@localhost:5432/shopwave_db"
    secret_key: str = "changeme-use-a-real-secret-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    stripe_secret_key: str = ""
    frontend_url: str = "http://localhost:3000"

    model_config = SettingsConfigDict(
        env_file=str(ENV_PATH),
        extra="ignore",
    )


settings = Settings()

# Fallback for environments where process-level settings resolution can miss .env values.
if not settings.stripe_secret_key:
    env_values = dotenv_values(ENV_PATH)
    settings.stripe_secret_key = env_values.get("STRIPE_SECRET_KEY", "")
