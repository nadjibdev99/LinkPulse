"""Pydantic v2 schemas for Admin RBAC moderation and overview endpoints."""

from typing import Literal

from pydantic import BaseModel, EmailStr, Field

from schemas.click import StatusCounts, TimeSeriesPoint
from schemas.link import SpecLinkResponse
from schemas.user import UTCDatetime

DisableReason = Literal["phishing", "spam", "malware", "other"]


class LinkOwnerInfo(BaseModel):
    """Embedded owner summary included in AdminLink responses."""

    id: int
    name: str
    email: EmailStr


class AdminLinkResponse(SpecLinkResponse):
    """Link response extended with owner metadata for administrators."""

    owner: LinkOwnerInfo


class AdminDisableRequest(BaseModel):
    """Request body for `POST /api/admin/links/{id}/disable`."""

    reason: DisableReason
    note: str | None = Field(default=None, max_length=500)


class AdminTopLinkItem(BaseModel):
    """Top-performing link summary for `AdminOverview`."""

    id: int
    code: str
    short_url: str
    click_count: int = Field(..., ge=0)


class AdminOverviewResponse(BaseModel):
    """Platform-wide overview returned by `GET /api/admin/overview`."""

    total_users: int = Field(..., ge=0)
    new_users_7d: int = Field(..., ge=0)
    total_links: int = Field(..., ge=0)
    total_clicks: int = Field(..., ge=0)
    clicks_change_pct: int | None
    disabled_links: int = Field(..., ge=0)
    counts: StatusCounts
    series: list[TimeSeriesPoint]
    latest_links: list[AdminLinkResponse]
    top_links: list[AdminTopLinkItem]


class AdminUserResponse(BaseModel):
    """User summary with aggregated link and click totals for `GET /api/admin/users`."""

    id: int
    name: str
    email: EmailStr
    role: str
    links_count: int = Field(..., ge=0)
    total_clicks: int = Field(..., ge=0)
    created_at: UTCDatetime
