"""Pydantic settings configured via environment variables."""

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_SECRET_KEY = "change-me-to-a-secure-random-value"


class WellNestSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Database
    DATABASE_URL: str = "postgresql+psycopg2://postgres:password@localhost:5432/wellnest"
    # Connection pool (keep small when connecting through a Supabase pooler)
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_RECYCLE_SECONDS: int = 1800

    # Application
    SECRET_KEY: str = DEFAULT_SECRET_KEY
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    APP_ENV: str = "development"

    # Authentication abuse prevention (per client IP + email, per minute)
    AUTH_RATE_LIMIT_PER_MINUTE: int = 10

    # AI (Groq - server-side only; never expose to the frontend)
    GROQ_API_KEY: str = ""
    AI_MODEL: str = "openai/gpt-oss-120b"
    AI_API_BASE_URL: str = "https://api.groq.com/openai/v1"
    AI_TIMEOUT_SECONDS: float = 30.0
    AI_MAX_INPUT_CHARS: int = 2000
    AI_MAX_HISTORY_MESSAGES: int = 20
    AI_RATE_LIMIT_PER_MINUTE: int = 10
    AI_MAX_MESSAGES_PER_CONVERSATION: int = 100
    AI_MAX_CONVERSATIONS: int = 50
    AI_MAX_OUTPUT_TOKENS: int = 1024

    # CORS settings parsed from ALLOWED_ORIGINS
    # Frontend origin that will receive API requests
    FRONTEND_URL: str = "http://localhost:5173"

    @model_validator(mode="after")
    def _require_secure_secret_in_production(self):
        if self.APP_ENV == "production" and (
            not self.SECRET_KEY or self.SECRET_KEY == DEFAULT_SECRET_KEY
        ):
            raise ValueError(
                "SECRET_KEY must be set to a secure, unique value when APP_ENV=production"
            )
        return self


settings = WellNestSettings()