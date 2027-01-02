"""Admin RBAC business logic for platform overview, moderation, and users."""

import math
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from models.click import Click
from models.link import Link
from models.user import User
from schemas.admin import (
    AdminDisableRequest,
    AdminLinkResponse,
    AdminOverviewResponse,
    AdminTopLinkItem,
    AdminUserResponse,
    LinkOwnerInfo,
)
from schemas.click import StatsResponse
from schemas.link import PageResponse
from services.analytics_service import (
    build_stats_for_link,
    build_zero_filled_series,
    compute_change_pct,
    compute_status_counts,
    query_daily_counts_map,
)
from services.link_service import (
    LinkNotFoundError,
    build_short_url,
    compute_status,
    now_for_db_dialect,
    sql_status_filter,
)


def serialize_admin_link(
    link: Link,
    *,
    now: datetime | None = None,
) -> AdminLinkResponse:
    """Convert an ORM Link (with eager-loaded owner) into AdminLinkResponse."""
    owner_name = link.owner.name or link.owner.username
    return AdminLinkResponse(
        id=link.id,
        code=link.short_code,
        short_url=build_short_url(link.short_code),
        destination_url=link.original_url,
        status=compute_status(link, now=now),
        click_count=link.click_count,
        max_clicks=link.max_clicks,
        expires_at=link.expires_at,
        created_at=link.created_at,
        disabled_reason=link.disabled_reason,
        disabled_note=link.disabled_note,
        owner=LinkOwnerInfo(
            id=link.owner.id,
            name=owner_name,
            email=link.owner.email,
        ),
    )


def get_admin_overview(
    db: Session,
    *,
    period: int = 7,
) -> AdminOverviewResponse:
    """Build platform-wide statistics, chart series, and top/latest links."""
    now_utc = datetime.now(UTC)
    today_utc = now_utc.date()
    today_start = datetime.combine(today_utc, datetime.min.time(), tzinfo=UTC)
    period_start = today_start - timedelta(days=period - 1)
    prev_period_start = period_start - timedelta(days=period)
    seven_days_ago = now_utc - timedelta(days=7)

    period_start_sql = now_for_db_dialect(db, period_start)
    prev_start_sql = now_for_db_dialect(db, prev_period_start)
    seven_days_sql = now_for_db_dialect(db, seven_days_ago)

    total_users = int(db.scalar(select(func.count(User.id))) or 0)
    new_users_7d = int(
        db.scalar(select(func.count(User.id)).where(User.created_at >= seven_days_sql))
        or 0
    )

    link_totals = db.execute(
        select(
            func.count(Link.id).label("total_links"),
            func.coalesce(func.sum(Link.click_count), 0).label("total_clicks"),
        )
    ).one()

    counts = compute_status_counts(db)

    current_clicks = int(
        db.scalar(
            select(func.count(Click.id)).where(Click.clicked_at >= period_start_sql)
        )
        or 0
    )
    previous_clicks = int(
        db.scalar(
            select(func.count(Click.id)).where(
                Click.clicked_at >= prev_start_sql,
                Click.clicked_at < period_start_sql,
            )
        )
        or 0
    )
    clicks_change_pct = compute_change_pct(current_clicks, previous_clicks)

    daily_map = query_daily_counts_map(db, [Click.clicked_at >= period_start_sql])
    series = build_zero_filled_series(
        daily_map,
        period_days=period,
        end_date=today_utc,
    )

    latest_rows = list(
        db.scalars(
            select(Link)
            .options(selectinload(Link.owner))
            .order_by(Link.created_at.desc(), Link.id.desc())
            .limit(5)
        ).all()
    )
    top_rows = list(
        db.scalars(
            select(Link).order_by(Link.click_count.desc(), Link.id.desc()).limit(5)
        ).all()
    )

    return AdminOverviewResponse(
        total_users=total_users,
        new_users_7d=new_users_7d,
        total_links=int(link_totals.total_links or 0),
        total_clicks=int(link_totals.total_clicks or 0),
        clicks_change_pct=clicks_change_pct,
        disabled_links=counts.disabled,
        counts=counts,
        series=series,
        latest_links=[serialize_admin_link(row, now=now_utc) for row in latest_rows],
        top_links=[
            AdminTopLinkItem(
                id=row.id,
                code=row.short_code,
                short_url=build_short_url(row.short_code),
                click_count=row.click_count,
            )
            for row in top_rows
        ],
    )


def list_admin_links(
    db: Session,
    *,
    search: str | None = None,
    status_filter: str = "all",
    sort: str = "newest",
    page: int = 1,
    page_size: int = 8,
) -> PageResponse[AdminLinkResponse]:
    """Return paginated links across all users using selectinload to prevent N+1."""
    now_sql = now_for_db_dialect(db)
    conditions = []

    needs_owner_join = bool(search and search.strip())
    if needs_owner_join:
        pattern = f"%{search.strip()}%"  # type: ignore[union-attr]
        conditions.append(
            or_(
                Link.short_code.ilike(pattern),
                Link.original_url.ilike(pattern),
                User.email.ilike(pattern),
            )
        )

    if status_filter != "all":
        status_expr = sql_status_filter(status_filter, now_sql)
        if status_expr is not None:
            conditions.append(status_expr)

    count_stmt = select(func.count(Link.id))
    if needs_owner_join:
        count_stmt = count_stmt.select_from(Link).join(User, Link.user_id == User.id)
    if conditions:
        count_stmt = count_stmt.where(*conditions)
    total = int(db.scalar(count_stmt) or 0)

    order_map = {
        "newest": (Link.created_at.desc(), Link.id.desc()),
        "oldest": (Link.created_at.asc(), Link.id.asc()),
        "most_clicks": (Link.click_count.desc(), Link.id.desc()),
        "fewest_clicks": (Link.click_count.asc(), Link.id.asc()),
    }
    order_clauses = order_map.get(sort, order_map["newest"])

    list_stmt = select(Link).options(selectinload(Link.owner))
    if needs_owner_join:
        list_stmt = list_stmt.join(User, Link.user_id == User.id)
    if conditions:
        list_stmt = list_stmt.where(*conditions)
    list_stmt = (
        list_stmt.order_by(*order_clauses)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    rows = list(db.scalars(list_stmt).all())
    pages = math.ceil(total / page_size) if total > 0 else 0
    now_utc = datetime.now(UTC)
    return PageResponse(
        items=[serialize_admin_link(row, now=now_utc) for row in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


def get_admin_link_stats(
    db: Session,
    link_id: int,
    *,
    period: int = 7,
) -> StatsResponse:
    """Fetch Section 9 analytics for any link regardless of owner."""
    link = db.get(Link, link_id)
    if link is None:
        raise LinkNotFoundError("Link not found.")
    return build_stats_for_link(db, link, period=period)


def disable_link_as_admin(
    db: Session,
    link_id: int,
    admin_id: int,
    payload: AdminDisableRequest,
) -> AdminLinkResponse:
    """Disable any link with a moderation reason and optional note."""
    link = db.scalar(
        select(Link).options(selectinload(Link.owner)).where(Link.id == link_id)
    )
    if link is None:
        raise LinkNotFoundError("Link not found.")

    link.is_disabled = True
    link.disabled_reason = payload.reason
    link.disabled_note = payload.note.strip() if payload.note else None
    link.disabled_at = datetime.now(UTC)
    link.disabled_by = admin_id

    db.commit()
    db.refresh(link)
    return serialize_admin_link(link)


def enable_link_as_admin(db: Session, link_id: int) -> AdminLinkResponse:
    """Re-enable a previously disabled link and clear moderation metadata."""
    link = db.scalar(
        select(Link).options(selectinload(Link.owner)).where(Link.id == link_id)
    )
    if link is None:
        raise LinkNotFoundError("Link not found.")

    link.is_disabled = False
    link.is_active = True
    link.disabled_reason = None
    link.disabled_note = None
    link.disabled_at = None
    link.disabled_by = None

    db.commit()
    db.refresh(link)
    return serialize_admin_link(link)


def admin_delete_link(db: Session, link_id: int) -> None:
    """Delete any link as an administrator."""
    link = db.get(Link, link_id)
    if link is None:
        raise LinkNotFoundError("Link not found.")
    db.delete(link)
    db.commit()


def list_admin_users(
    db: Session,
    *,
    search: str | None = None,
    role: str = "all",
    page: int = 1,
    page_size: int = 8,
) -> PageResponse[AdminUserResponse]:
    """List users with aggregated link counts and total clicks in a single SQL query."""
    conditions = []
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        conditions.append(
            or_(
                User.name.ilike(pattern),
                User.username.ilike(pattern),
                User.email.ilike(pattern),
            )
        )
    if role in {"user", "admin"}:
        conditions.append(User.role == role)

    total = int(db.scalar(select(func.count(User.id)).where(*conditions)) or 0)
    pages = math.ceil(total / page_size) if total > 0 else 0

    rows = db.execute(
        select(
            User,
            func.count(Link.id).label("links_count"),
            func.coalesce(func.sum(Link.click_count), 0).label("total_clicks"),
        )
        .outerjoin(Link, Link.user_id == User.id)
        .where(*conditions)
        .group_by(User.id)
        .order_by(User.created_at.desc(), User.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    items = [
        AdminUserResponse(
            id=user.id,
            name=user.name or user.username,
            email=user.email,
            role=user.role,
            links_count=int(links_count or 0),
            total_clicks=int(total_clicks or 0),
            created_at=user.created_at,
        )
        for user, links_count, total_clicks in rows
    ]

    return PageResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )
