"""Shortened link management (CRUD, stats, activation, and QR code) endpoints."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query, Request, Response, status
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from routes.auth import get_current_user
from schemas.click import PeriodDays, StatsResponse
from schemas.link import (
    LinkCreate,
    LinkListResponse,
    LinkResponse,
    LinkUpdate,
    PageResponse,
    SpecLinkCreate,
    SpecLinkResponse,
    SpecLinkUpdate,
)
from services.analytics_service import build_stats_for_link
from services.link_service import (
    DuplicateAliasError,
    InvalidDestinationError,
    LinkDisabledError,
    LinkNotFoundError,
    LinkPermissionError,
    RedirectLoopDetectedError,
    ShortCodeGenerationError,
    build_short_url,
    create_link,
    create_spec_link,
    delete_link,
    get_owned_link,
    list_spec_user_links,
    list_user_links,
    serialize_link,
    serialize_spec_link,
    set_link_active_state,
    update_link,
    update_spec_link,
)
from services.qr_service import generate_qr_png
from utils.errors import AppError

spec_router = APIRouter(prefix="/api/links", tags=["Links"])
router = APIRouter(
    prefix="/api/v1/links",
    tags=["Links (Legacy)"],
    include_in_schema=False,
)


def _raise_link_http_error(exc: Exception) -> None:
    """Translate link domain exceptions into Section 8 AppError responses."""
    if isinstance(exc, LinkNotFoundError):
        raise AppError(status.HTTP_404_NOT_FOUND, str(exc), "not_found") from exc
    if isinstance(exc, LinkPermissionError):
        raise AppError(status.HTTP_403_FORBIDDEN, str(exc), "forbidden") from exc
    if isinstance(exc, DuplicateAliasError):
        raise AppError(status.HTTP_409_CONFLICT, str(exc), "alias_taken") from exc
    if isinstance(exc, LinkDisabledError):
        raise AppError(status.HTTP_409_CONFLICT, str(exc), "link_disabled") from exc
    if isinstance(exc, RedirectLoopDetectedError):
        raise AppError(status.HTTP_400_BAD_REQUEST, str(exc), "redirect_loop") from exc
    if isinstance(exc, InvalidDestinationError):
        raise AppError(status.HTTP_400_BAD_REQUEST, str(exc), "unsafe_url") from exc
    if isinstance(exc, ShortCodeGenerationError):
        raise AppError(
            status.HTTP_503_SERVICE_UNAVAILABLE, str(exc), "server_error"
        ) from exc
    raise AppError(
        status.HTTP_500_INTERNAL_SERVER_ERROR,
        "Unexpected link service error.",
        "server_error",
    ) from exc


@spec_router.post(
    "",
    response_model=SpecLinkResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a shortened link",
)
def spec_create_short_link(
    payload: SpecLinkCreate,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SpecLinkResponse:
    """Create a short link with a 7-char Base62 code or optional custom alias."""
    request_host = request.headers.get("host")
    try:
        link = create_spec_link(
            db,
            current_user.id,
            payload,
            request_host=request_host,
        )
    except (
        InvalidDestinationError,
        DuplicateAliasError,
        ShortCodeGenerationError,
    ) as exc:
        _raise_link_http_error(exc)
    return serialize_spec_link(link)


@spec_router.get(
    "",
    response_model=PageResponse[SpecLinkResponse],
    summary="List authenticated user's shortened links",
)
def spec_list_links(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    search: Annotated[str | None, Query(max_length=100)] = None,
    status_filter: Annotated[
        Literal["all", "active", "limit_reached", "expired", "disabled"],
        Query(alias="status"),
    ] = "all",
    sort: Literal["newest", "oldest", "most_clicks", "fewest_clicks"] = "newest",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 8,
) -> PageResponse[SpecLinkResponse]:
    """Return paginated links owned by the user with search, status, and sort."""
    return list_spec_user_links(
        db,
        current_user.id,
        search=search,
        status_filter=status_filter,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@spec_router.get(
    "/{link_id}",
    response_model=SpecLinkResponse,
    summary="Get a single link by ID",
)
def spec_get_link(
    link_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SpecLinkResponse:
    """Retrieve one link owned by the authenticated user."""
    try:
        link = get_owned_link(db, link_id, current_user.id)
    except (LinkNotFoundError, LinkPermissionError) as exc:
        _raise_link_http_error(exc)
    return serialize_spec_link(link)


@spec_router.patch(
    "/{link_id}",
    response_model=SpecLinkResponse,
    summary="Update a shortened link",
)
def spec_patch_link(
    link_id: int,
    payload: SpecLinkUpdate,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SpecLinkResponse:
    """Update destination_url, expires_at, or max_clicks (null clears a value)."""
    request_host = request.headers.get("host")
    try:
        link = update_spec_link(
            db,
            link_id,
            current_user.id,
            payload,
            request_host=request_host,
        )
    except (
        LinkNotFoundError,
        LinkPermissionError,
        LinkDisabledError,
        InvalidDestinationError,
    ) as exc:
        _raise_link_http_error(exc)
    return serialize_spec_link(link)


@spec_router.delete(
    "/{link_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a shortened link",
)
def spec_delete_link(
    link_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Response:
    """Delete a user-owned link and all associated clicks."""
    try:
        delete_link(db, link_id, current_user.id)
    except (LinkNotFoundError, LinkPermissionError) as exc:
        _raise_link_http_error(exc)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@spec_router.get(
    "/{link_id}/stats",
    response_model=StatsResponse,
    summary="Get click analytics for a single link",
)
def spec_get_link_stats(
    link_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    period: PeriodDays = 7,
) -> StatsResponse:
    """Return time series, browser/OS/country distributions, and recent 5 clicks."""
    try:
        link = get_owned_link(db, link_id, current_user.id)
    except (LinkNotFoundError, LinkPermissionError) as exc:
        _raise_link_http_error(exc)
    return build_stats_for_link(db, link, period=period)


@spec_router.get(
    "/{link_id}/qr",
    summary="Generate PNG QR code for a shortened link",
    responses={
        200: {
            "content": {"image/png": {}},
            "description": "PNG QR code image encoding short_url.",
        }
    },
)
def spec_download_link_qr(
    link_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    download: bool = False,
    box_size: Annotated[int, Query(ge=4, le=20)] = 10,
) -> Response:
    """Stream an in-memory PNG QR code (`?download=1` adds Content-Disposition)."""
    try:
        link = get_owned_link(db, link_id, current_user.id)
    except (LinkNotFoundError, LinkPermissionError) as exc:
        _raise_link_http_error(exc)

    short_url = build_short_url(link.short_code)
    png_bytes = generate_qr_png(short_url, box_size=box_size)
    headers = {}
    if download:
        filename = f"linkpulse-{link.short_code}.png"
        headers["Content-Disposition"] = f'attachment; filename="{filename}"'
    return Response(content=png_bytes, media_type="image/png", headers=headers)


# --- Legacy `/api/v1/links` endpoints preserved for backward compatibility ---


@router.post("", response_model=LinkResponse, status_code=status.HTTP_201_CREATED)
def create_short_link(
    payload: LinkCreate,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> LinkResponse:
    """Create a short link via `/api/v1/links`."""
    request_host = request.headers.get("host")
    try:
        link = create_link(db, current_user.id, payload, request_host=request_host)
    except (
        InvalidDestinationError,
        DuplicateAliasError,
        ShortCodeGenerationError,
    ) as exc:
        _raise_link_http_error(exc)
    return serialize_link(link)


@router.get("", response_model=LinkListResponse)
def list_links(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    is_active: bool | None = None,
    search: Annotated[str | None, Query(max_length=100)] = None,
) -> LinkListResponse:
    """List user links via `/api/v1/links`."""
    items, total = list_user_links(
        db,
        current_user.id,
        skip=skip,
        limit=limit,
        is_active=is_active,
        search=search,
    )
    return LinkListResponse(
        items=[serialize_link(item) for item in items],
        total=total,
        skip=skip,
        limit=limit,
    )


@router.get("/{link_id}", response_model=LinkResponse)
def get_link(
    link_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> LinkResponse:
    """Get one link via `/api/v1/links/{link_id}`."""
    try:
        link = get_owned_link(db, link_id, current_user.id)
    except (LinkNotFoundError, LinkPermissionError) as exc:
        _raise_link_http_error(exc)
    return serialize_link(link)


@router.patch("/{link_id}", response_model=LinkResponse)
def patch_link(
    link_id: int,
    payload: LinkUpdate,
    request: Request,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> LinkResponse:
    """Update a link via `/api/v1/links/{link_id}`."""
    request_host = request.headers.get("host")
    try:
        link = update_link(
            db,
            link_id,
            current_user.id,
            payload,
            request_host=request_host,
        )
    except (
        LinkNotFoundError,
        LinkPermissionError,
        LinkDisabledError,
        InvalidDestinationError,
    ) as exc:
        _raise_link_http_error(exc)
    return serialize_link(link)


@router.patch("/{link_id}/activate", response_model=LinkResponse)
def activate_link(
    link_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> LinkResponse:
    """Enable redirection for a user-owned link."""
    try:
        link = set_link_active_state(db, link_id, current_user.id, is_active=True)
    except (LinkNotFoundError, LinkPermissionError, LinkDisabledError) as exc:
        _raise_link_http_error(exc)
    return serialize_link(link)


@router.patch("/{link_id}/deactivate", response_model=LinkResponse)
def deactivate_link(
    link_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> LinkResponse:
    """Pause redirection for a user-owned link without deleting it."""
    try:
        link = set_link_active_state(db, link_id, current_user.id, is_active=False)
    except (LinkNotFoundError, LinkPermissionError, LinkDisabledError) as exc:
        _raise_link_http_error(exc)
    return serialize_link(link)


@router.delete("/{link_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_link(
    link_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Response:
    """Delete a user-owned link via `/api/v1/links/{link_id}`."""
    try:
        delete_link(db, link_id, current_user.id)
    except (LinkNotFoundError, LinkPermissionError) as exc:
        _raise_link_http_error(exc)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{link_id}/qr")
def download_link_qr(
    link_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    box_size: Annotated[int, Query(ge=4, le=20)] = 10,
) -> Response:
    """Download PNG QR code via `/api/v1/links/{link_id}/qr`."""
    try:
        link = get_owned_link(db, link_id, current_user.id)
    except (LinkNotFoundError, LinkPermissionError) as exc:
        _raise_link_http_error(exc)

    short_url = build_short_url(link.short_code)
    png_bytes = generate_qr_png(short_url, box_size=box_size)
    filename = f"linkpulse-{link.short_code}.png"
    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
