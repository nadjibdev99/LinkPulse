"""Pydantic v2 schemas for user authentication and profile responses."""

from datetime import UTC, datetime
from typing import Annotated

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    PlainSerializer,
    field_validator,
)


def _format_utc_z(value: datetime) -> str:
    """Serialize any datetime as an ISO 8601 UTC string ending with Z."""
    aware = value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)
    return aware.isoformat().replace("+00:00", "Z")


UTCDatetime = Annotated[datetime, PlainSerializer(_format_utc_z, return_type=str)]


class UserBase(BaseModel):
    """Shared user identity fields."""

    email: EmailStr
    username: str = Field(
        ...,
        min_length=3,
        max_length=50,
        pattern=r"^[a-zA-Z0-9_-]+$",
        description="Alphanumeric handle (underscores and hyphens allowed).",
    )

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        """Trim and lowercase email addresses consistently."""
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("username", mode="before")
    @classmethod
    def strip_username(cls, value: str) -> str:
        """Trim surrounding whitespace from usernames before regex validation."""
        return value.strip() if isinstance(value, str) else value


class UserCreate(UserBase):
    """Legacy registration payload accepting username, email, and password."""

    password: str = Field(..., min_length=8, max_length=128)
    name: str | None = Field(default=None, min_length=2, max_length=80)

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        """Require at least one letter and digit, and reject blank passwords."""
        if not value.strip():
            raise ValueError("Password cannot be blank.")
        if not any(ch.isalpha() for ch in value) or not any(
            ch.isdigit() for ch in value
        ):
            raise ValueError("Password must contain at least one letter and one digit.")
        return value


class SpecRegisterRequest(BaseModel):
    """Registration payload matching the LinkPulse frontend and backend spec."""

    name: str = Field(..., min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("name", mode="before")
    @classmethod
    def strip_name(cls, value: str) -> str:
        """Trim whitespace around full name."""
        return value.strip() if isinstance(value, str) else value

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        """Trim and lowercase email addresses consistently."""
        return value.strip().lower() if isinstance(value, str) else value

    @field_validator("password")
    @classmethod
    def validate_password_not_blank(cls, value: str) -> str:
        """Reject whitespace-only passwords."""
        if not value.strip():
            raise ValueError("Password cannot be blank.")
        return value


class UserLogin(BaseModel):
    """Login request payload."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        """Trim and lowercase email addresses consistently."""
        return value.strip().lower() if isinstance(value, str) else value


class SpecUserResponse(BaseModel):
    """Public user shape {id, name, email, role} used by frontend and spec."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: str


class UserResponse(UserBase):
    """Public user profile returned by `/api/v1/auth` (never exposes password hash)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str = ""
    role: str = "user"
    is_active: bool
    created_at: UTCDatetime

    @field_validator("name", mode="before")
    @classmethod
    def default_name(cls, value: str | None) -> str:
        """Coerce None on unsaved ORM objects to empty string."""
        return value if value is not None else ""

    @field_validator("role", mode="before")
    @classmethod
    def default_role(cls, value: str | None) -> str:
        """Coerce None on unsaved ORM objects to default role 'user'."""
        return value if value is not None else "user"


class Token(BaseModel):
    """JWT access token response returned on login and spec registration."""

    access_token: str
    token_type: str = "bearer"
    user: SpecUserResponse | None = None


class TokenData(BaseModel):
    """Decoded JWT subject and role payload used internally."""

    sub: str | None = None
    role: str | None = None
