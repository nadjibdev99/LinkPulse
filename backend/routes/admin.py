"""Admin RBAC moderation, platform overview, and user management endpoints."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from routes.auth import require_admin
from schemas.admin import (
    AdminDisableRequest,
    AdminLinkResponse,
    AdminOverviewResponse,
    AdminUserResponse,
)
from schemas.click import PeriodDays, StatsResponse
from schemas.link import PageResponse
from services.admin_service import (
    admin_delete_link,
    disable_link_as_admin,
    enable_link_as_admin,
    get_admin_link_stats,
    get_admin_overview,
    list_admin_links,
    list_admin_users,
)
from services.link_service import LinkNotFoundError
from utils.errors import AppError

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get(
    "/overview",
    response_model=AdminOverviewResponse,
    summary="Get platform-wide admin overview",
)
def read_admin_overview(
    _admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
    period: PeriodDays = 7,
) -> AdminOverviewResponse:
    """Return user counts, link totals, daily clicks, latest links, and top links."""
    return get_admin_overview(db, period=period)


@router.get(
    "/links",
    response_model=PageResponse[AdminLinkResponse],
    summary="List all links across all users",
)
def read_admin_links(
    _admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
    search: Annotated[str | None, Query(max_length=120)] = None,
    status_filter: Annotated[
        Literal["all", "active", "limit_reached", "expired", "disabled"],
        Query(alias="status"),
    ] = "all",
    sort: Literal["newest", "oldest", "most_clicks", "fewest_clicks"] = "newest",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 8,
) -> PageResponse[AdminLinkResponse]:
    """List paginated links with owner details, search, status filter, and sort."""
    return list_admin_links(
        db,
        search=search,
        status_filter=status_filter,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/links/{link_id}/stats",
    response_model=StatsResponse,
    summary="Get analytics for any link as admin",
)
def read_admin_link_stats(
    link_id: int,
    _admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
    period: PeriodDays = 7,
) -> StatsResponse:
    """Return detailed statistics for any link regardless of owner."""
    try:
        return get_admin_link_stats(db, link_id, period=period)
    except LinkNotFoundError as exc:
        raise AppError(status.HTTP_404_NOT_FOUND, str(exc), "not_found") from exc


@router.post(
    "/links/{link_id}/disable",
    response_model=AdminLinkResponse,
    summary="Disable a link for policy violation",
)
def disable_link(
    link_id: int,
    payload: AdminDisableRequest,
    admin_user: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> AdminLinkResponse:
    """Disable any link with a policy reason and optional moderation note."""
    try:
        return disable_link_as_admin(db, link_id, admin_user.id, payload)
    except LinkNotFoundError as exc:
        raise AppError(status.HTTP_404_NOT_FOUND, str(exc), "not_found") from exc


@router.post(
    "/links/{link_id}/enable",
    response_model=AdminLinkResponse,
    summary="Re-enable a disabled link",
)
def enable_link(
    link_id: int,
    _admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> AdminLinkResponse:
    """Re-enable a disabled link and clear moderation fields."""
    try:
        return enable_link_as_admin(db, link_id)
    except LinkNotFoundError as exc:
        raise AppError(status.HTTP_404_NOT_FOUND, str(exc), "not_found") from exc


@router.delete(
    "/links/{link_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete any link as admin",
)
def delete_link_admin(
    link_id: int,
    _admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
) -> Response:
    """Delete any shortened link and its associated click events."""
    try:
        admin_delete_link(db, link_id)
    except LinkNotFoundError as exc:
        raise AppError(status.HTTP_404_NOT_FOUND, str(exc), "not_found") from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/users",
    response_model=PageResponse[AdminUserResponse],
    summary="List platform users with link and click counts",
)
def read_admin_users(
    _admin: Annotated[User, Depends(require_admin)],
    db: Annotated[Session, Depends(get_db)],
    search: Annotated[str | None, Query(max_length=120)] = None,
    role: Literal["all", "user", "admin"] = "all",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 8,
) -> PageResponse[AdminUserResponse]:
    """Return paginated users with aggregated link counts and total clicks."""
    return list_admin_users(
        db,
        search=search,
        role=role,
        page=page,
        page_size=page_size,
    )
