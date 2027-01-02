"""Pydantic v2 schemas for creating, updating, and returning shortened links."""

from datetime import UTC, datetime
from typing import Literal

from pydantic import AnyHttpUrl, BaseModel, ConfigDict, Field, field_validator

from schemas.user import UTCDatetime

MAX_URL_LENGTH = 2048
RESERVED_ALIASES = frozenset(
    {
        "api",
        "docs",
        "redoc",
        "openapi.json",
        "health",
        "admin",
        "login",
        "register",
        "dashboard",
        "links",
        "static",
        "favicon.ico",
        "robots.txt",
        "auth",
    }
)

LinkStatus = Literal["active", "limit_reached", "expired", "disabled"]


def _validate_url_length(value: AnyHttpUrl | None) -> AnyHttpUrl | None:
    """Ensure validated HTTP/HTTPS URLs do not exceed maximum allowed length."""
    if value is not None and len(str(value)) > MAX_URL_LENGTH:
        raise ValueError(f"URL must not exceed {MAX_URL_LENGTH} characters.")
    return value


def _normalize_title(value: str | None) -> str | None:
    """Trim title whitespace and convert empty strings to None."""
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned if cleaned else None


def _validate_future_utc_datetime(value: datetime | None) -> datetime | None:
    """Normalize naive datetimes to UTC and reject expiration dates in the past."""
    if value is None:
        return None
    aware_value = (
        value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)
    )
    if aware_value <= datetime.now(UTC):
        raise ValueError("Choose a date in the future")
    return aware_value


def _validate_alias_value(value: str | None) -> str | None:
    """Trim alias, reject blank strings, and block reserved path keywords."""
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if cleaned.lower() in RESERVED_ALIASES:
        raise ValueError(f"Alias '{cleaned}' is reserved and cannot be used.")
    return cleaned


class LinkBase(BaseModel):
    """Shared validated fields for `/api/v1/links` creation."""

    original_url: AnyHttpUrl
    title: str | None = Field(default=None, max_length=255)
    expires_at: datetime | None = None
    max_clicks: int | None = Field(default=None, gt=0, le=10_000_000)

    @field_validator("original_url")
    @classmethod
    def check_url_length(cls, value: AnyHttpUrl) -> AnyHttpUrl:
        """Enforce maximum URL length."""
        result = _validate_url_length(value)
        assert result is not None
        return result

    @field_validator("title", mode="before")
    @classmethod
    def clean_title(cls, value: str | None) -> str | None:
        """Strip whitespace from optional title."""
        return _normalize_title(value)

    @field_validator("expires_at")
    @classmethod
    def check_expires_at_future(cls, value: datetime | None) -> datetime | None:
        """Ensure optional expiration timestamp is in the future."""
        return _validate_future_utc_datetime(value)


class LinkCreate(LinkBase):
    """Request payload for creating a new shortened link via `/api/v1/links`."""

    custom_alias: str | None = Field(
        default=None,
        min_length=3,
        max_length=30,
        pattern=r"^[a-zA-Z0-9_-]+$",
    )

    @field_validator("custom_alias", mode="before")
    @classmethod
    def clean_alias(cls, value: str | None) -> str | None:
        """Trim surrounding whitespace and convert blank aliases to None."""
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None

    @field_validator("custom_alias")
    @classmethod
    def reject_reserved_aliases(cls, value: str | None) -> str | None:
        """Prevent custom aliases from shadowing API or documentation routes."""
        return _validate_alias_value(value)


class LinkUpdate(BaseModel):
    """Partial update payload (PATCH) for modifying an existing link."""

    original_url: AnyHttpUrl | None = None
    title: str | None = Field(default=None, max_length=255)
    expires_at: datetime | None = None
    max_clicks: int | None = Field(default=None, gt=0, le=10_000_000)
    is_active: bool | None = None

    @field_validator("original_url")
    @classmethod
    def check_url_length(cls, value: AnyHttpUrl | None) -> AnyHttpUrl | None:
        """Enforce maximum URL length when updating destination URL."""
        return _validate_url_length(value)

    @field_validator("title", mode="before")
    @classmethod
    def clean_title(cls, value: str | None) -> str | None:
        """Strip whitespace from optional title."""
        return _normalize_title(value)

    @field_validator("expires_at")
    @classmethod
    def check_expires_at_future(cls, value: datetime | None) -> datetime | None:
        """Ensure updated expiration timestamp is in the future."""
        return _validate_future_utc_datetime(value)


class LinkResponse(BaseModel):
    """Serialized shortened link returned by `/api/v1/links`."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    original_url: str
    short_code: str
    short_url: str | None = None
    title: str | None
    is_custom_alias: bool
    is_active: bool
    is_disabled: bool = False
    disabled_reason: str | None = None
    disabled_note: str | None = None
    expires_at: UTCDatetime | None
    max_clicks: int | None
    click_count: int
    created_at: UTCDatetime
    updated_at: UTCDatetime

    @field_validator("is_disabled", mode="before")
    @classmethod
    def default_is_disabled(cls, value: bool | None) -> bool:
        """Coerce None on unsaved ORM objects to False."""
        return bool(value) if value is not None else False


class LinkListResponse(BaseModel):
    """Paginated list of shortened links returned by `/api/v1/links`."""

    items: list[LinkResponse]
    total: int = Field(..., ge=0)
    skip: int = Field(..., ge=0)
    limit: int = Field(..., gt=0)


class SpecLinkCreate(BaseModel):
    """Create link payload matching Section 9 of the LinkPulse specification."""

    destination_url: str = Field(..., min_length=1, max_length=MAX_URL_LENGTH)
    alias: str | None = Field(
        default=None,
        min_length=3,
        max_length=30,
        pattern=r"^[a-zA-Z0-9-]+$",
    )
    expires_at: datetime | None = None
    max_clicks: int | None = Field(default=None, ge=1, le=10_000_000)

    @field_validator("destination_url", mode="before")
    @classmethod
    def strip_destination_url(cls, value: str) -> str:
        """Trim surrounding whitespace from destination URL."""
        return value.strip() if isinstance(value, str) else value

    @field_validator("alias", mode="before")
    @classmethod
    def clean_alias(cls, value: str | None) -> str | None:
        """Trim surrounding whitespace and convert blank aliases to None."""
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None

    @field_validator("alias")
    @classmethod
    def reject_reserved_aliases(cls, value: str | None) -> str | None:
        """Reject reserved route names as custom aliases."""
        return _validate_alias_value(value)

    @field_validator("expires_at")
    @classmethod
    def check_expires_at_future(cls, value: datetime | None) -> datetime | None:
        """Require expiration dates to be strictly in the future."""
        return _validate_future_utc_datetime(value)


class SpecLinkUpdate(BaseModel):
    """Partial update payload matching Section 9 (`PATCH /api/links/{id}`)."""

    destination_url: str | None = Field(
        default=None, min_length=1, max_length=MAX_URL_LENGTH
    )
    expires_at: datetime | None = None
    max_clicks: int | None = Field(default=None, ge=1, le=10_000_000)

    @field_validator("destination_url", mode="before")
    @classmethod
    def strip_destination_url(cls, value: str | None) -> str | None:
        """Trim surrounding whitespace when destination_url is provided."""
        return value.strip() if isinstance(value, str) else value

    @field_validator("expires_at")
    @classmethod
    def check_expires_at_future(cls, value: datetime | None) -> datetime | None:
        """Require expiration dates to be strictly in the future."""
        return _validate_future_utc_datetime(value)


class SpecLinkResponse(BaseModel):
    """Link response shape defined in Section 9 of the LinkPulse specification."""

    id: int
    code: str
    short_url: str
    destination_url: str
    status: LinkStatus
    click_count: int = Field(..., ge=0)
    max_clicks: int | None
    expires_at: UTCDatetime | None
    created_at: UTCDatetime
    disabled_reason: str | None = None
    disabled_note: str | None = None


class PageResponse[ItemT](BaseModel):
    """Generic paginated response `{items, total, page, page_size, pages}`."""

    items: list[ItemT]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)
    pages: int = Field(..., ge=0)
