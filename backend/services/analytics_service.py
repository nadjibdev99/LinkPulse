"""Click tracking persistence and SQLAlchemy analytics aggregations."""

import logging
from datetime import UTC, date, datetime, timedelta

from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from models.click import Click
from models.link import Link
from schemas.click import (
    BreakdownItem,
    ClickResponse,
    CountryBreakdownItem,
    CountryTopItem,
    DashboardResponse,
    LinkAnalyticsResponse,
    NamedBreakdownItem,
    OverviewAnalyticsResponse,
    RecentClickItem,
    StatsResponse,
    StatusCounts,
    TimeSeriesPoint,
    TopLinkItem,
)
from services.link_service import (
    build_short_url,
    get_owned_link,
    now_for_db_dialect,
    serialize_spec_link,
)
from utils.geoip import lookup_geoip
from utils.ua_parser import parse_user_agent

logger = logging.getLogger(__name__)


def compute_change_pct(current: int, previous: int) -> int | None:
    """Compute integer percentage change vs previous period; None when previous is 0."""
    if previous <= 0:
        return None
    return round(((current - previous) / previous) * 100)


def build_zero_filled_series(
    counts_by_date: dict[str, int],
    *,
    period_days: int,
    end_date: date | None = None,
) -> list[TimeSeriesPoint]:
    """Return exactly ``period_days`` UTC date points ending at ``end_date``."""
    last_day = end_date or datetime.now(UTC).date()
    start_day = last_day - timedelta(days=period_days - 1)
    series: list[TimeSeriesPoint] = []
    for offset in range(period_days):
        day_str = (start_day + timedelta(days=offset)).isoformat()
        series.append(
            TimeSeriesPoint(date=day_str, clicks=int(counts_by_date.get(day_str, 0)))
        )
    return series


def build_top_four_plus_other(
    rows: list[tuple[str, int]],
    total: int,
) -> list[NamedBreakdownItem]:
    """Group sorted (name, count) rows into top 4 items plus an Other bucket."""
    if total <= 0 or not rows:
        return []
    top_rows = rows[:4]
    other_count = sum(count for _, count in rows[4:])
    result = [
        NamedBreakdownItem(
            name=name,
            count=count,
            pct=round((count / total) * 100),
        )
        for name, count in top_rows
    ]
    if other_count > 0:
        result.append(
            NamedBreakdownItem(
                name="Other",
                count=other_count,
                pct=round((other_count / total) * 100),
            )
        )
    return result


def build_country_breakdown(
    rows: list[tuple[str | None, str, int]],
    total: int,
) -> list[CountryBreakdownItem]:
    """Group sorted (code, name, count) rows into top 4 countries plus Other."""
    if total <= 0 or not rows:
        return []
    top_rows = rows[:4]
    other_count = sum(count for _, _, count in rows[4:])
    result = [
        CountryBreakdownItem(
            code=code,
            name=name,
            count=count,
            pct=round((count / total) * 100),
        )
        for code, name, count in top_rows
    ]
    if other_count > 0:
        result.append(
            CountryBreakdownItem(
                code=None,
                name="Other",
                count=other_count,
                pct=round((other_count / total) * 100),
            )
        )
    return result


def record_click(
    db: Session,
    *,
    link_id: int,
    ip_address: str | None = None,
    user_agent: str | None = None,
    referrer: str | None = None,
) -> Click:
    """Enrich and persist a single click event without storing visitor IP addresses."""
    parsed_ua = parse_user_agent(user_agent)
    geo = lookup_geoip(ip_address)

    cleaned_ua = user_agent.strip()[:512] if user_agent and user_agent.strip() else None
    cleaned_ref = referrer.strip() if referrer and referrer.strip() else None

    click = Click(
        link_id=link_id,
        # Privacy requirement: never persist raw visitor IP addresses.
        ip_address=None,
        country_code=geo.country_code,
        country=geo.country,
        city=geo.city,
        browser=parsed_ua.browser,
        os=parsed_ua.os,
        device_type=parsed_ua.device_type,
        user_agent=cleaned_ua,
        referrer=cleaned_ref,
    )
    db.add(click)
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise
    db.refresh(click)
    return click


def record_click_in_background(
    bind: Engine,
    *,
    link_id: int,
    ip_address: str | None = None,
    user_agent: str | None = None,
    referrer: str | None = None,
) -> None:
    """Background task wrapper opening a dedicated session to record a click safely."""
    session_factory = sessionmaker(autocommit=False, autoflush=False, bind=bind)
    with session_factory() as db:
        try:
            record_click(
                db,
                link_id=link_id,
                ip_address=ip_address,
                user_agent=user_agent,
                referrer=referrer,
            )
        except Exception:
            logger.exception("Failed to record analytics click for link_id=%s", link_id)


def _dialect_name(db: Session) -> str:
    """Return the active SQLAlchemy dialect name (e.g. postgresql or sqlite)."""
    bind = db.get_bind()
    return bind.dialect.name if bind is not None else "postgresql"


def day_bucket_expr(db: Session):
    """Return a SQL expression formatting Click.clicked_at as YYYY-MM-DD in UTC."""
    if _dialect_name(db) == "sqlite":
        return func.strftime("%Y-%m-%d", Click.clicked_at)
    return func.to_char(Click.clicked_at.op("AT TIME ZONE")("UTC"), "YYYY-MM-DD")


def month_bucket_expr(db: Session):
    """Return a SQL expression formatting Click.clicked_at as YYYY-MM in UTC."""
    if _dialect_name(db) == "sqlite":
        return func.strftime("%Y-%m", Click.clicked_at)
    return func.to_char(Click.clicked_at.op("AT TIME ZONE")("UTC"), "YYYY-MM")


def query_daily_counts_map(
    db: Session,
    filters: list,
    *,
    join_link: bool = False,
) -> dict[str, int]:
    """Query daily click counts as a `{YYYY-MM-DD: count}` mapping via SQL GROUP BY."""
    bucket_col = day_bucket_expr(db).label("bucket")
    stmt = select(bucket_col, func.count(Click.id).label("clicks"))
    if join_link:
        stmt = stmt.select_from(Click).join(Link, Click.link_id == Link.id)
    stmt = stmt.where(*filters).group_by(bucket_col).order_by(bucket_col.asc())
    rows = db.execute(stmt).all()
    return {str(row.bucket): int(row.clicks) for row in rows if row.bucket}


def _query_time_series(
    db: Session,
    bucket_expr,
    filters: list,
    *,
    join_link: bool = False,
) -> list[TimeSeriesPoint]:
    """Run a GROUP BY time-bucket query ordered chronologically."""
    label_col = bucket_expr.label("bucket")
    stmt = select(label_col, func.count(Click.id).label("clicks"))
    if join_link:
        stmt = stmt.select_from(Click).join(Link, Click.link_id == Link.id)
    stmt = stmt.where(*filters).group_by(label_col).order_by(label_col.asc())

    rows = db.execute(stmt).all()
    return [
        TimeSeriesPoint(date=row.bucket, clicks=int(row.clicks))
        for row in rows
        if row.bucket
    ]


def _query_breakdown(
    db: Session,
    column,
    filters: list,
    *,
    join_link: bool = False,
    include_unknown: bool = True,
    unknown_label: str = "Unknown",
    limit: int | None = 10,
) -> list[BreakdownItem]:
    """Run a GROUP BY breakdown query for browser, OS, device, country, or city."""
    query_filters = list(filters)
    if include_unknown:
        label_col = func.coalesce(column, unknown_label).label("label")
    else:
        query_filters.append(column.is_not(None))
        query_filters.append(column != "Unknown")
        label_col = column.label("label")

    count_col = func.count(Click.id).label("count")
    stmt = select(label_col, count_col)
    if join_link:
        stmt = stmt.select_from(Click).join(Link, Click.link_id == Link.id)
    stmt = (
        stmt.where(*query_filters)
        .group_by(label_col)
        .order_by(count_col.desc(), label_col.asc())
    )
    if limit is not None:
        stmt = stmt.limit(limit)
    rows = db.execute(stmt).all()
    return [BreakdownItem(label=str(row.label), count=int(row.count)) for row in rows]


def _query_country_rows(
    db: Session,
    filters: list,
) -> list[tuple[str | None, str, int]]:
    """Aggregate clicks by country_code and country name via SQL GROUP BY."""
    name_col = func.coalesce(Click.country, "Unknown").label("country_name")
    code_col = func.max(Click.country_code).label("country_code")
    count_col = func.count(Click.id).label("count")
    rows = db.execute(
        select(code_col, name_col, count_col)
        .where(*filters)
        .group_by(name_col)
        .order_by(count_col.desc(), name_col.asc())
    ).all()
    return [(row.country_code, str(row.country_name), int(row.count)) for row in rows]


def compute_status_counts(
    db: Session,
    *,
    owner_id: int | None = None,
) -> StatusCounts:
    """Compute counts of active, limit_reached, expired, and disabled links in SQL."""
    now_sql = now_for_db_dialect(db)
    disabled_cond = or_(Link.is_disabled.is_(True), Link.is_active.is_(False))
    enabled_cond = and_(Link.is_disabled.is_(False), Link.is_active.is_(True))
    expired_cond = and_(
        enabled_cond,
        Link.expires_at.is_not(None),
        Link.expires_at <= now_sql,
    )
    not_expired_cond = or_(Link.expires_at.is_(None), Link.expires_at > now_sql)
    limit_reached_cond = and_(
        enabled_cond,
        not_expired_cond,
        Link.max_clicks.is_not(None),
        Link.click_count >= Link.max_clicks,
    )
    active_cond = and_(
        enabled_cond,
        not_expired_cond,
        or_(Link.max_clicks.is_(None), Link.click_count < Link.max_clicks),
    )

    stmt = select(
        func.coalesce(func.sum(case((active_cond, 1), else_=0)), 0).label("active"),
        func.coalesce(func.sum(case((limit_reached_cond, 1), else_=0)), 0).label(
            "limit_reached"
        ),
        func.coalesce(func.sum(case((expired_cond, 1), else_=0)), 0).label("expired"),
        func.coalesce(func.sum(case((disabled_cond, 1), else_=0)), 0).label("disabled"),
    )
    if owner_id is not None:
        stmt = stmt.where(Link.user_id == owner_id)

    row = db.execute(stmt).one()
    return StatusCounts(
        active=int(row.active or 0),
        limit_reached=int(row.limit_reached or 0),
        expired=int(row.expired or 0),
        disabled=int(row.disabled or 0),
    )


def build_stats_for_link(
    db: Session,
    link: Link,
    *,
    period: int = 7,
) -> StatsResponse:
    """Build the Section 9 StatsResponse for any link (used by owner & admin)."""
    now_utc = datetime.now(UTC)
    today_utc = now_utc.date()
    today_start = datetime.combine(today_utc, datetime.min.time(), tzinfo=UTC)
    yesterday_start = today_start - timedelta(days=1)
    period_start = today_start - timedelta(days=period - 1)

    today_start_sql = now_for_db_dialect(db, today_start)
    yesterday_start_sql = now_for_db_dialect(db, yesterday_start)
    period_start_sql = now_for_db_dialect(db, period_start)

    base_filters = [Click.link_id == link.id]
    period_filters = [Click.link_id == link.id, Click.clicked_at >= period_start_sql]

    daily_map = query_daily_counts_map(db, period_filters)
    series = build_zero_filled_series(
        daily_map,
        period_days=period,
        end_date=today_utc,
    )

    clicks_today = int(
        db.scalar(
            select(func.count(Click.id)).where(
                Click.link_id == link.id,
                Click.clicked_at >= today_start_sql,
            )
        )
        or 0
    )
    clicks_yesterday = int(
        db.scalar(
            select(func.count(Click.id)).where(
                Click.link_id == link.id,
                Click.clicked_at >= yesterday_start_sql,
                Click.clicked_at < today_start_sql,
            )
        )
        or 0
    )
    clicks_today_change_pct = compute_change_pct(clicks_today, clicks_yesterday)

    last_click_at = db.scalar(select(func.max(Click.clicked_at)).where(*base_filters))

    period_click_total = int(
        db.scalar(select(func.count(Click.id)).where(*period_filters)) or 0
    )
    browser_items = _query_breakdown(
        db,
        Click.browser,
        period_filters,
        unknown_label="Other",
        limit=None,
    )
    os_items = _query_breakdown(
        db,
        Click.os,
        period_filters,
        unknown_label="Other",
        limit=None,
    )
    country_rows = _query_country_rows(db, period_filters)

    browsers = build_top_four_plus_other(
        [(item.label, item.count) for item in browser_items],
        period_click_total,
    )
    operating_systems = build_top_four_plus_other(
        [(item.label, item.count) for item in os_items],
        period_click_total,
    )
    countries = build_country_breakdown(country_rows, period_click_total)

    top_country: CountryTopItem | None = None
    known_countries = [c for c in countries if c.name != "Unknown"]
    if known_countries:
        first = known_countries[0]
        top_country = CountryTopItem(code=first.code, name=first.name, pct=first.pct)
    elif countries:
        first = countries[0]
        top_country = CountryTopItem(code=first.code, name=first.name, pct=first.pct)

    recent_rows = list(
        db.scalars(
            select(Click)
            .where(*base_filters)
            .order_by(Click.clicked_at.desc(), Click.id.desc())
            .limit(5)
        ).all()
    )
    recent_clicks = [
        RecentClickItem(
            clicked_at=row.clicked_at,
            country_code=row.country_code,
            country_name=row.country or "Unknown",
            browser=row.browser or "Other",
            os=row.os or "Other",
        )
        for row in recent_rows
    ]

    return StatsResponse(
        link=serialize_spec_link(link, now=now_utc),
        total_clicks=link.click_count,
        clicks_today=clicks_today,
        clicks_today_change_pct=clicks_today_change_pct,
        last_click_at=last_click_at,
        top_country=top_country,
        series=series,
        browsers=browsers,
        os=operating_systems,
        countries=countries,
        recent_clicks=recent_clicks,
    )


def get_user_dashboard(
    db: Session,
    user_id: int,
    *,
    period: int = 7,
) -> DashboardResponse:
    """Build the Section 9 DashboardResponse for `/api/dashboard`."""
    now_utc = datetime.now(UTC)
    today_utc = now_utc.date()
    today_start = datetime.combine(today_utc, datetime.min.time(), tzinfo=UTC)
    period_start = today_start - timedelta(days=period - 1)
    prev_period_start = period_start - timedelta(days=period)

    period_start_sql = now_for_db_dialect(db, period_start)
    prev_start_sql = now_for_db_dialect(db, prev_period_start)

    totals = db.execute(
        select(
            func.count(Link.id).label("total_links"),
            func.coalesce(func.sum(Link.click_count), 0).label("total_clicks"),
        ).where(Link.user_id == user_id)
    ).one()

    counts = compute_status_counts(db, owner_id=user_id)

    current_period_clicks = int(
        db.scalar(
            select(func.count(Click.id))
            .select_from(Click)
            .join(Link, Click.link_id == Link.id)
            .where(Link.user_id == user_id, Click.clicked_at >= period_start_sql)
        )
        or 0
    )
    previous_period_clicks = int(
        db.scalar(
            select(func.count(Click.id))
            .select_from(Click)
            .join(Link, Click.link_id == Link.id)
            .where(
                Link.user_id == user_id,
                Click.clicked_at >= prev_start_sql,
                Click.clicked_at < period_start_sql,
            )
        )
        or 0
    )
    clicks_change_pct = compute_change_pct(
        current_period_clicks,
        previous_period_clicks,
    )

    daily_map = query_daily_counts_map(
        db,
        [Link.user_id == user_id, Click.clicked_at >= period_start_sql],
        join_link=True,
    )
    series = build_zero_filled_series(
        daily_map,
        period_days=period,
        end_date=today_utc,
    )

    recent_rows = list(
        db.scalars(
            select(Link)
            .where(Link.user_id == user_id)
            .order_by(Link.created_at.desc(), Link.id.desc())
            .limit(5)
        ).all()
    )

    return DashboardResponse(
        total_links=int(totals.total_links or 0),
        total_clicks=int(totals.total_clicks or 0),
        clicks_change_pct=clicks_change_pct,
        active_links=counts.active,
        expired_links=counts.expired + counts.limit_reached,
        counts=counts,
        series=series,
        recent_links=[serialize_spec_link(item, now=now_utc) for item in recent_rows],
    )


def get_link_analytics(
    db: Session,
    link_id: int,
    user_id: int,
    *,
    recent_limit: int = 20,
) -> LinkAnalyticsResponse:
    """Return aggregated click analytics for `/api/v1/analytics/links/{id}`."""
    link = get_owned_link(db, link_id, user_id)
    filters = [Click.link_id == link.id]

    clicks_by_day = _query_time_series(db, day_bucket_expr(db), filters)
    clicks_by_month = _query_time_series(db, month_bucket_expr(db), filters)
    browsers = _query_breakdown(db, Click.browser, filters, include_unknown=True)
    operating_systems = _query_breakdown(db, Click.os, filters, include_unknown=True)
    devices = _query_breakdown(db, Click.device_type, filters, include_unknown=True)
    countries = _query_breakdown(db, Click.country, filters, include_unknown=False)
    cities = _query_breakdown(db, Click.city, filters, include_unknown=False)

    recent_rows = list(
        db.scalars(
            select(Click)
            .where(*filters)
            .order_by(Click.clicked_at.desc(), Click.id.desc())
            .limit(recent_limit)
        ).all()
    )

    return LinkAnalyticsResponse(
        link_id=link.id,
        short_code=link.short_code,
        total_clicks=link.click_count,
        clicks_by_day=clicks_by_day,
        clicks_by_month=clicks_by_month,
        browsers=browsers,
        operating_systems=operating_systems,
        devices=devices,
        countries=countries,
        cities=cities,
        recent_clicks=[ClickResponse.model_validate(item) for item in recent_rows],
    )


def get_user_overview_analytics(
    db: Session,
    user_id: int,
    *,
    base_url: str | None = None,
    top_limit: int = 5,
) -> OverviewAnalyticsResponse:
    """Return aggregated analytics for `/api/v1/analytics/overview`."""
    summary_row = db.execute(
        select(
            func.count(Link.id).label("total_links"),
            func.coalesce(
                func.sum(case((Link.is_active.is_(True), 1), else_=0)),
                0,
            ).label("active_links"),
            func.coalesce(func.sum(Link.click_count), 0).label("total_clicks"),
        ).where(Link.user_id == user_id)
    ).one()

    owner_filters = [Link.user_id == user_id]
    clicks_by_day = _query_time_series(
        db, day_bucket_expr(db), owner_filters, join_link=True
    )
    clicks_by_month = _query_time_series(
        db, month_bucket_expr(db), owner_filters, join_link=True
    )
    browsers = _query_breakdown(
        db, Click.browser, owner_filters, join_link=True, include_unknown=True
    )
    operating_systems = _query_breakdown(
        db, Click.os, owner_filters, join_link=True, include_unknown=True
    )
    devices = _query_breakdown(
        db, Click.device_type, owner_filters, join_link=True, include_unknown=True
    )
    countries = _query_breakdown(
        db, Click.country, owner_filters, join_link=True, include_unknown=False
    )

    top_link_rows = list(
        db.scalars(
            select(Link)
            .where(Link.user_id == user_id)
            .order_by(Link.click_count.desc(), Link.created_at.desc(), Link.id.desc())
            .limit(top_limit)
        ).all()
    )
    top_links = []
    for item in top_link_rows:
        dto = TopLinkItem.model_validate(item)
        dto.short_url = build_short_url(item.short_code, base_url=base_url)
        top_links.append(dto)

    return OverviewAnalyticsResponse(
        total_links=int(summary_row.total_links or 0),
        active_links=int(summary_row.active_links or 0),
        total_clicks=int(summary_row.total_clicks or 0),
        clicks_by_day=clicks_by_day,
        clicks_by_month=clicks_by_month,
        browsers=browsers,
        operating_systems=operating_systems,
        devices=devices,
        countries=countries,
        top_links=top_links,
    )
