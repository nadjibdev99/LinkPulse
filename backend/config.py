"""Application configuration loaded from environment variables."""

import json
from functools import lru_cache
from typing import Annotated

from pydantic import AliasChoices, Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    """Typed settings loaded from `.env` and environment variables."""

    DATABASE_URL: str

    APP_NAME: str = "LinkPulse"
    APP_ENV: str = Field(
        default="development",
        validation_alias=AliasChoices("APP_ENV", "ENVIRONMENT"),
    )
    DEBUG: bool = False
    BASE_URL: str = "http://localhost:8000"
    FRONTEND_URL: str = "http://localhost:5173"
    CORS_ORIGINS: Annotated[list[str], NoDecode] = ["http://localhost:5173"]

    SECRET_KEY: str = Field(
        validation_alias=AliasChoices("SECRET_KEY", "JWT_SECRET"),
    )
    ALGORITHM: str = Field(
        default="HS256",
        validation_alias=AliasChoices("ALGORITHM", "JWT_ALGORITHM"),
    )
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    SHORT_CODE_LENGTH: int = 7
    GEOIP_ENABLED: bool = True
    GEOIP_TIMEOUT_SECONDS: float = Field(
        default=1.5,
        validation_alias=AliasChoices("GEOIP_TIMEOUT_SECONDS", "GEO_TIMEOUT_SECONDS"),
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        """Support both JSON arrays and comma-separated origin lists in `.env`."""
        if isinstance(value, str):
            stripped = value.strip()
            if not stripped:
                return []
            if stripped.startswith("["):
                parsed = json.loads(stripped)
                return [
                    str(origin).strip().rstrip("/")
                    for origin in parsed
                    if str(origin).strip()
                ]
            return [
                origin.strip().rstrip("/")
                for origin in stripped.split(",")
                if origin.strip()
            ]
        return [
            str(origin).strip().rstrip("/") for origin in value if str(origin).strip()
        ]

    @field_validator("BASE_URL", "FRONTEND_URL", mode="before")
    @classmethod
    def normalize_urls(cls, value: str) -> str:
        """Strip any trailing slash from base URLs for consistent checks."""
        return value.strip().rstrip("/") if isinstance(value, str) else value


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
