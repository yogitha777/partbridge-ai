import secrets
from functools import lru_cache
from typing import Literal

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_REGION_CENTER = {
    "name": "Auto Nagar, Visakhapatnam",
    "city": "Visakhapatnam",
    "state": "Andhra Pradesh",
    "country": "India",
    "latitude": 17.6838,
    "longitude": 83.2055,
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    environment: Literal["development", "test", "production"] = "development"
    app_name: str = "PartBridge AI API"
    api_v1_prefix: str = "/api/v1"
    database_url: str = "sqlite:///./partbridge.db"

    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    gemini_api_key: str | None = None
    auto_seed_demo_data: bool = False

    @field_validator("access_token_expire_minutes")
    @classmethod
    def validate_token_expiry(cls, value: int) -> int:
        if value < 5 or value > 1440:
            raise ValueError("ACCESS_TOKEN_EXPIRE_MINUTES must be between 5 and 1440")
        return value

    @model_validator(mode="after")
    def validate_secret(self) -> "Settings":
        placeholder_values = {
            "",
            "replace-with-a-random-32-plus-character-secret",
            "change-me",
            "secret",
        }
        secret = self.jwt_secret.strip()
        if secret in placeholder_values:
            if self.environment == "production":
                raise ValueError(
                    "JWT_SECRET must be set to a strong random value in production."
                )
            # Ephemeral per-process secret for local development / tests when unset.
            self.jwt_secret = secrets.token_urlsafe(48)
        elif self.environment == "production" and len(secret) < 32:
            raise ValueError(
                "JWT_SECRET must be at least 32 characters long in production."
            )
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        origins = [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]
        return origins

    @property
    def gemini_enabled(self) -> bool:
        return bool(self.gemini_api_key and self.gemini_api_key.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
