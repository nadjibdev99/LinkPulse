"""Pydantic v2 schemas for click tracking, stats, and dashboard analytics."""

from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

from schemas.link import SpecLinkResponse
from schemas.user import UTCDatetime


def _validate_period_days(value: int) -> int:
    """Ensure analytics period query parameter is 7, 30, or 90 days."""
    if value not in (7, 30, 90):
        raise ValueError("Period must be 7, 30, or 90 days.")
    return value


PeriodDays = Annotated[int, AfterValidator(_validate_period_days)]


class ClickCreate(BaseModel):
    """Internal payload passed to the analytics service when logging a click."""

    link_id: int = Field(..., gt=0)
    ip_address: str | None = Field(default=None, max_length=45)
    country_code: str | None = Field(default=None, max_length=8)
    country: str | None = Field(default=None, max_length=100)
    city: str | None = Field(default=None, max_length=100)
    browser: str | None = Field(default=None, max_length=100)
    os: str | None = Field(default=None, max_length=100)
    device_type: str | None = Field(default=None, max_length=50)
    user_agent: str | None = Field(default=None, max_length=512)
    referrer: str | None = None


class ClickResponse(BaseModel):
    """Public/owner-facing click event record (omits raw ip_address for privacy)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    link_id: int
    clicked_at: UTCDatetime
    country_code: str | None = None
    country: str | None
    city: str | None
    browser: str | None
    os: str | None
    device_type: str | None
    referrer: str | None


class BreakdownItem(BaseModel):
    """Single aggregated category count (browser, OS, device type, or country)."""

    label: str
    count: int = Field(..., ge=0)


class TimeSeriesPoint(BaseModel):
    """Aggregated click count for a single date bucket (YYYY-MM-DD or YYYY-MM)."""

    date: str
    clicks: int = Field(..., ge=0)


class TopLinkItem(BaseModel):
    """Summary metrics for a top-performing shortened link."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    short_code: str
    short_url: str | None = None
    title: str | None
    original_url: str
    click_count: int = Field(..., ge=0)
    is_active: bool
    created_at: UTCDatetime


class LinkAnalyticsResponse(BaseModel):
    """Aggregated campaign analytics response for `/api/v1/analytics/links/{id}`."""

    link_id: int
    short_code: str
    total_clicks: int = Field(..., ge=0)
    clicks_by_day: list[TimeSeriesPoint]
    clicks_by_month: list[TimeSeriesPoint] = Field(default_factory=list)
    browsers: list[BreakdownItem]
    operating_systems: list[BreakdownItem]
    devices: list[BreakdownItem]
    countries: list[BreakdownItem]
    cities: list[BreakdownItem] = Field(default_factory=list)
    recent_clicks: list[ClickResponse]


class OverviewAnalyticsResponse(BaseModel):
    """Aggregated campaign analytics for `/api/v1/analytics/overview`."""

    total_links: int = Field(..., ge=0)
    active_links: int = Field(..., ge=0)
    total_clicks: int = Field(..., ge=0)
    clicks_by_day: list[TimeSeriesPoint]
    clicks_by_month: list[TimeSeriesPoint]
    browsers: list[BreakdownItem]
    operating_systems: list[BreakdownItem]
    devices: list[BreakdownItem]
    countries: list[BreakdownItem]
    top_links: list[TopLinkItem]


class NamedBreakdownItem(BaseModel):
    """Breakdown entry `{name, count, pct}` for browser and OS charts."""

    name: str
    count: int = Field(..., ge=0)
    pct: int = Field(..., ge=0, le=100)


class CountryTopItem(BaseModel):
    """Top country summary `{code, name, pct}`."""

    code: str | None
    name: str
    pct: int = Field(..., ge=0, le=100)


class CountryBreakdownItem(BaseModel):
    """Country distribution entry `{code, name, count, pct}`."""

    code: str | None
    name: str
    count: int = Field(..., ge=0)
    pct: int = Field(..., ge=0, le=100)


class RecentClickItem(BaseModel):
    """Recent click row `{clicked_at, country_code, country_name, browser, os}`."""

    clicked_at: UTCDatetime
    country_code: str | None
    country_name: str
    browser: str
    os: str


class StatsResponse(BaseModel):
    """Detailed link analytics shape defined in Section 9 of the LinkPulse spec."""

    link: SpecLinkResponse
    total_clicks: int = Field(..., ge=0)
    clicks_today: int = Field(..., ge=0)
    clicks_today_change_pct: int | None
    last_click_at: UTCDatetime | None
    top_country: CountryTopItem | None
    series: list[TimeSeriesPoint]
    browsers: list[NamedBreakdownItem]
    os: list[NamedBreakdownItem]
    countries: list[CountryBreakdownItem]
    recent_clicks: list[RecentClickItem]


class StatusCounts(BaseModel):
    """Breakdown of links across computed statuses."""

    active: int = Field(..., ge=0)
    limit_reached: int = Field(..., ge=0)
    expired: int = Field(..., ge=0)
    disabled: int = Field(..., ge=0)


class DashboardResponse(BaseModel):
    """User dashboard overview shape defined in Section 9 (`GET /api/dashboard`)."""

    total_links: int = Field(..., ge=0)
    total_clicks: int = Field(..., ge=0)
    clicks_change_pct: int | None
    active_links: int = Field(..., ge=0)
    expired_links: int = Field(..., ge=0)
    counts: StatusCounts
    series: list[TimeSeriesPoint]
    recent_links: list[SpecLinkResponse]
