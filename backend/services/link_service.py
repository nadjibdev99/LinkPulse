"""Business logic for link CRUD, Base62 generation, status, ownership, and redirects."""

import math
from datetime import UTC, datetime

from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from config import get_settings
from models.link import Link
from schemas.link import (
    RESERVED_ALIASES,
    LinkCreate,
    LinkResponse,
    LinkStatus,
    LinkUpdate,
    PageResponse,
    SpecLinkCreate,
    SpecLinkResponse,
    SpecLinkUpdate,
)
from utils.base62 import generate_short_code
from utils.url_validator import (
    RedirectLoopError,
    UnsafeURLError,
    validate_destination_url,
)

MAX_CODE_GENERATION_ATTEMPTS = 5


class LinkServiceError(Exception):
    """Base exception for link management and redirect business errors."""


class LinkNotFoundError(LinkServiceError):
    """Raised when a link ID or short code does not exist."""


class LinkPermissionError(LinkServiceError):
    """Raised when a user tries to access or modify another user's link."""


class DuplicateAliasError(LinkServiceError):
    """Raised when a requested custom alias is already in use."""


class LinkDisabledError(LinkServiceError):
    """Raised when an owner tries to edit a link disabled by an administrator."""


class InvalidDestinationError(LinkServiceError):
    """Raised when a destination URL fails safety validation."""


class RedirectLoopDetectedError(InvalidDestinationError):
    """Raised when a destination URL points back to LinkPulse."""


class ShortCodeGenerationError(LinkServiceError):
    """Raised when a unique Base62 short code cannot be allocated after retries."""


class LinkUnavailableError(LinkServiceError):
    """Raised when a link is inactive, disabled, expired, or reached max clicks."""


class LinkDisabledRedirectError(LinkUnavailableError):
    """Raised during redirect when a link is disabled or deactivated."""


class LinkExpiredRedirectError(LinkUnavailableError):
    """Raised during redirect when expiration date or max_clicks has been reached."""

    def __init__(self, message: str, *, reason: str = "date") -> None:
        super().__init__(message)
        self.reason = reason


def normalize_utc(value: datetime) -> datetime:
    """Attach UTC tzinfo to naive timestamps (e.g. from SQLite) for safe comparison."""
    return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


def compute_status(link: Link, now: datetime | None = None) -> LinkStatus:
    """Compute link status deterministically in priority order.

    Priority: disabled -> expired -> limit_reached -> active.
    """
    current_time = normalize_utc(now) if now is not None else datetime.now(UTC)
    if link.is_disabled or not link.is_active:
        return "disabled"
    if link.expires_at is not None and normalize_utc(link.expires_at) <= current_time:
        return "expired"
    if link.max_clicks is not None and link.click_count >= link.max_clicks:
        return "limit_reached"
    return "active"


def sql_status_filter(status_value: str, now_for_sql: datetime):
    """Return a SQLAlchemy filter expression matching compute_status(link, now)."""
    disabled_expr = or_(Link.is_disabled.is_(True), Link.is_active.is_(False))
    enabled_expr = and_(Link.is_disabled.is_(False), Link.is_active.is_(True))
    expired_expr = and_(Link.expires_at.is_not(None), Link.expires_at <= now_for_sql)
    not_expired_expr = or_(Link.expires_at.is_(None), Link.expires_at > now_for_sql)
    limit_reached_expr = and_(
        Link.max_clicks.is_not(None),
        Link.click_count >= Link.max_clicks,
    )
    under_limit_expr = or_(
        Link.max_clicks.is_(None),
        Link.click_count < Link.max_clicks,
    )

    if status_value == "disabled":
        return disabled_expr
    if status_value == "expired":
        return and_(enabled_expr, expired_expr)
    if status_value == "limit_reached":
        return and_(enabled_expr, not_expired_expr, limit_reached_expr)
    if status_value == "active":
        return and_(enabled_expr, not_expired_expr, under_limit_expr)
    return None


def now_for_db_dialect(db: Session, now_utc: datetime | None = None) -> datetime:
    """Return naive UTC for SQLite queries and aware UTC for PostgreSQL queries."""
    current = normalize_utc(now_utc) if now_utc is not None else datetime.now(UTC)
    bind = db.get_bind()
    if bind is not None and bind.dialect.name == "sqlite":
        return current.replace(tzinfo=None)
    return current


def build_short_url(short_code: str, base_url: str | None = None) -> str:
    """Build the full public short URL from BASE_URL and short_code."""
    resolved_base = (base_url or get_settings().BASE_URL).rstrip("/")
    return f"{resolved_base}/{short_code}"


def serialize_link(link: Link, base_url: str | None = None) -> LinkResponse:
    """Convert an ORM Link into a LinkResponse populated with short_url."""
    response = LinkResponse.model_validate(link)
    response.short_url = build_short_url(link.short_code, base_url=base_url)
    return response


def serialize_spec_link(
    link: Link,
    *,
    base_url: str | None = None,
    now: datetime | None = None,
) -> SpecLinkResponse:
    """Convert an ORM Link into the Section 9 SpecLinkResponse shape."""
    return SpecLinkResponse(
        id=link.id,
        code=link.short_code,
        short_url=build_short_url(link.short_code, base_url=base_url),
        destination_url=link.original_url,
        status=compute_status(link, now=now),
        click_count=link.click_count,
        max_clicks=link.max_clicks,
        expires_at=link.expires_at,
        created_at=link.created_at,
        disabled_reason=link.disabled_reason,
        disabled_note=link.disabled_note,
    )


def _validate_url_or_raise(url: str, *, request_host: str | None = None) -> str:
    """Validate destination URL against safety rules and redirect loops."""
    settings = get_settings()
    try:
        return validate_destination_url(
            url,
            base_url=settings.BASE_URL,
            frontend_url=settings.FRONTEND_URL,
            request_host=request_host,
        )
    except RedirectLoopError as exc:
        raise RedirectLoopDetectedError(str(exc)) from exc
    except UnsafeURLError as exc:
        raise InvalidDestinationError(str(exc)) from exc


def _allocate_unique_base62_code(db: Session, length: int) -> str:
    """Generate a Base62 short code that is neither reserved nor already persisted."""
    for _ in range(MAX_CODE_GENERATION_ATTEMPTS):
        candidate = generate_short_code(length)
        if candidate.lower() in RESERVED_ALIASES:
            continue
        exists = db.scalar(select(Link.id).where(Link.short_code == candidate))
        if exists is None:
            return candidate
    raise ShortCodeGenerationError("Unable to allocate a unique short code.")


def _persist_new_link(
    db: Session,
    *,
    user_id: int,
    validated_url: str,
    alias: str | None,
    title: str | None,
    expires_at: datetime | None,
    max_clicks: int | None,
    code_length: int | None = None,
) -> Link:
    """Persist a link with either a custom alias or a generated Base62 code."""
    settings = get_settings()
    target_length = (
        code_length if code_length is not None else settings.SHORT_CODE_LENGTH
    )

    if alias is not None:
        existing = db.scalar(select(Link.id).where(Link.short_code == alias))
        if existing is not None:
            raise DuplicateAliasError(f"Custom alias '{alias}' is already taken.")
        link = Link(
            user_id=user_id,
            original_url=validated_url,
            short_code=alias,
            title=title,
            is_custom_alias=True,
            is_active=True,
            is_disabled=False,
            expires_at=expires_at,
            max_clicks=max_clicks,
        )
        db.add(link)
        try:
            db.commit()
        except IntegrityError as exc:
            db.rollback()
            raise DuplicateAliasError(
                f"Custom alias '{alias}' is already taken."
            ) from exc
        db.refresh(link)
        return link

    for _ in range(MAX_CODE_GENERATION_ATTEMPTS):
        short_code = _allocate_unique_base62_code(db, target_length)
        link = Link(
            user_id=user_id,
            original_url=validated_url,
            short_code=short_code,
            title=title,
            is_custom_alias=False,
            is_active=True,
            is_disabled=False,
            expires_at=expires_at,
            max_clicks=max_clicks,
        )
        db.add(link)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            continue
        db.refresh(link)
        return link

    raise ShortCodeGenerationError("Unable to allocate a unique short code.")


def create_link(
    db: Session,
    user_id: int,
    payload: LinkCreate,
    *,
    request_host: str | None = None,
) -> Link:
    """Create a shortened link from the `/api/v1/links` payload."""
    validated_url = _validate_url_or_raise(
        str(payload.original_url),
        request_host=request_host,
    )
    return _persist_new_link(
        db,
        user_id=user_id,
        validated_url=validated_url,
        alias=payload.custom_alias,
        title=payload.title,
        expires_at=payload.expires_at,
        max_clicks=payload.max_clicks,
        code_length=6,
    )


def create_spec_link(
    db: Session,
    user_id: int,
    payload: SpecLinkCreate,
    *,
    request_host: str | None = None,
) -> Link:
    """Create a shortened link from the Section 9 `/api/links` payload."""
    validated_url = _validate_url_or_raise(
        payload.destination_url,
        request_host=request_host,
    )
    return _persist_new_link(
        db,
        user_id=user_id,
        validated_url=validated_url,
        alias=payload.alias,
        title=None,
        expires_at=payload.expires_at,
        max_clicks=payload.max_clicks,
    )


def list_user_links(
    db: Session,
    user_id: int,
    *,
    skip: int = 0,
    limit: int = 50,
    is_active: bool | None = None,
    search: str | None = None,
) -> tuple[list[Link], int]:
    """Return paginated links owned by user_id along with the total matching count."""
    conditions = [Link.user_id == user_id]
    if is_active is not None:
        conditions.append(Link.is_active.is_(is_active))
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        conditions.append(
            or_(
                Link.short_code.ilike(pattern),
                Link.original_url.ilike(pattern),
                Link.title.ilike(pattern),
            )
        )

    total = db.scalar(select(func.count(Link.id)).where(*conditions)) or 0
    items = list(
        db.scalars(
            select(Link)
            .where(*conditions)
            .order_by(Link.created_at.desc(), Link.id.desc())
            .offset(skip)
            .limit(limit)
        ).all()
    )
    return items, int(total)


def list_spec_user_links(
    db: Session,
    user_id: int,
    *,
    search: str | None = None,
    status_filter: str = "all",
    sort: str = "newest",
    page: int = 1,
    page_size: int = 8,
) -> PageResponse[SpecLinkResponse]:
    """Return paginated Section 9 links with status filtering and sorting."""
    now_sql = now_for_db_dialect(db)
    conditions = [Link.user_id == user_id]

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        conditions.append(
            or_(
                Link.short_code.ilike(pattern),
                Link.original_url.ilike(pattern),
            )
        )

    if status_filter != "all":
        status_expr = sql_status_filter(status_filter, now_sql)
        if status_expr is not None:
            conditions.append(status_expr)

    order_map = {
        "newest": (Link.created_at.desc(), Link.id.desc()),
        "oldest": (Link.created_at.asc(), Link.id.asc()),
        "most_clicks": (Link.click_count.desc(), Link.id.desc()),
        "fewest_clicks": (Link.click_count.asc(), Link.id.asc()),
    }
    order_clauses = order_map.get(sort, order_map["newest"])

    total = int(db.scalar(select(func.count(Link.id)).where(*conditions)) or 0)
    pages = math.ceil(total / page_size) if total > 0 else 0
    offset = (page - 1) * page_size

    rows = list(
        db.scalars(
            select(Link)
            .where(*conditions)
            .order_by(*order_clauses)
            .offset(offset)
            .limit(page_size)
        ).all()
    )
    now_utc = datetime.now(UTC)
    return PageResponse(
        items=[serialize_spec_link(row, now=now_utc) for row in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


def get_owned_link(db: Session, link_id: int, user_id: int) -> Link:
    """Fetch a link by ID and enforce that it belongs to user_id."""
    link = db.get(Link, link_id)
    if link is None:
        raise LinkNotFoundError("Link not found.")
    if link.user_id != user_id:
        raise LinkPermissionError("You do not have permission to access this link.")
    return link


def update_link(
    db: Session,
    link_id: int,
    user_id: int,
    payload: LinkUpdate,
    *,
    request_host: str | None = None,
) -> Link:
    """Partially update a user-owned link (`/api/v1/links/{id}`)."""
    link = get_owned_link(db, link_id, user_id)
    if link.is_disabled:
        raise LinkDisabledError(
            "This link has been disabled by an administrator and cannot be edited."
        )

    updates = payload.model_dump(exclude_unset=True)
    if "original_url" in updates:
        if updates["original_url"] is None:
            raise InvalidDestinationError(
                "This URL looks unsafe and cannot be shortened."
            )
        updates["original_url"] = _validate_url_or_raise(
            str(updates["original_url"]),
            request_host=request_host,
        )

    for field, value in updates.items():
        setattr(link, field, value)

    db.commit()
    db.refresh(link)
    return link


def update_spec_link(
    db: Session,
    link_id: int,
    user_id: int,
    payload: SpecLinkUpdate,
    *,
    request_host: str | None = None,
) -> Link:
    """Partially update a user-owned link via Section 9 `/api/links/{id}`."""
    link = get_owned_link(db, link_id, user_id)
    if link.is_disabled:
        raise LinkDisabledError(
            "This link has been disabled by an administrator and cannot be edited."
        )

    updates = payload.model_dump(exclude_unset=True)
    if "destination_url" in updates:
        raw_dest = updates.pop("destination_url")
        if raw_dest is None:
            raise InvalidDestinationError(
                "This URL looks unsafe and cannot be shortened."
            )
        link.original_url = _validate_url_or_raise(
            str(raw_dest),
            request_host=request_host,
        )

    if "expires_at" in updates:
        link.expires_at = updates["expires_at"]
    if "max_clicks" in updates:
        link.max_clicks = updates["max_clicks"]

    db.commit()
    db.refresh(link)
    return link


def set_link_active_state(
    db: Session,
    link_id: int,
    user_id: int,
    *,
    is_active: bool,
) -> Link:
    """Explicitly activate or deactivate a user-owned link."""
    link = get_owned_link(db, link_id, user_id)
    if link.is_disabled:
        raise LinkDisabledError(
            "This link has been disabled by an administrator and cannot be edited."
        )
    link.is_active = is_active
    db.commit()
    db.refresh(link)
    return link


def delete_link(db: Session, link_id: int, user_id: int) -> None:
    """Delete a user-owned link and cascade-delete its click analytics."""
    link = get_owned_link(db, link_id, user_id)
    db.delete(link)
    db.commit()


def resolve_and_consume_link_for_redirect(
    db: Session,
    short_code: str,
    *,
    request_host: str | None = None,
) -> Link:
    """Validate availability and atomically increment click_count for a redirect."""
    link = db.scalar(select(Link).where(Link.short_code == short_code))
    if link is None:
        raise LinkNotFoundError("Short link not found.")

    if link.is_disabled or not link.is_active:
        raise LinkDisabledRedirectError("This link is unavailable.")

    now_utc = datetime.now(UTC)
    if link.expires_at is not None and normalize_utc(link.expires_at) <= now_utc:
        raise LinkExpiredRedirectError(
            "This short link has expired.",
            reason="date",
        )

    if link.max_clicks is not None and link.click_count >= link.max_clicks:
        raise LinkExpiredRedirectError(
            "This short link has reached its maximum click limit.",
            reason="limit",
        )

    # Re-validate destination before redirecting so unsafe targets are never served.
    _validate_url_or_raise(link.original_url, request_host=request_host)

    # Atomic conditional UPDATE prevents concurrent clicks from exceeding max_clicks.
    now_sql = now_for_db_dialect(db, now_utc)
    stmt = (
        update(Link)
        .where(
            Link.id == link.id,
            Link.is_disabled.is_(False),
            Link.is_active.is_(True),
            or_(Link.expires_at.is_(None), Link.expires_at > now_sql),
            or_(Link.max_clicks.is_(None), Link.click_count < Link.max_clicks),
        )
        .values(click_count=Link.click_count + 1)
    )
    result = db.execute(stmt)
    if result.rowcount == 0:
        db.rollback()
        refreshed = db.get(Link, link.id)
        if refreshed is not None and (refreshed.is_disabled or not refreshed.is_active):
            raise LinkDisabledRedirectError("This link is unavailable.")
        if (
            refreshed is not None
            and refreshed.expires_at is not None
            and normalize_utc(refreshed.expires_at) <= datetime.now(UTC)
        ):
            raise LinkExpiredRedirectError(
                "This short link has expired.",
                reason="date",
            )
        raise LinkExpiredRedirectError(
            "This short link has reached its maximum click limit.",
            reason="limit",
        )

    db.commit()
    db.refresh(link)
    return link
