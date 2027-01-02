"""Campaign analytics HTTP endpoints (legacy `/api/v1/analytics` compatibility)."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from routes.auth import get_current_user
from schemas.click import LinkAnalyticsResponse, OverviewAnalyticsResponse
from services.analytics_service import get_link_analytics, get_user_overview_analytics
from services.link_service import LinkNotFoundError, LinkPermissionError
from utils.errors import AppError

router = APIRouter(
    prefix="/api/v1/analytics",
    tags=["Analytics (Legacy)"],
    include_in_schema=False,
)


@router.get("/overview", response_model=OverviewAnalyticsResponse)
def read_overview_analytics(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    top_limit: Annotated[int, Query(ge=1, le=20)] = 5,
) -> OverviewAnalyticsResponse:
    """Return total clicks, time-series charts, platform breakdowns, and top links."""
    return get_user_overview_analytics(db, current_user.id, top_limit=top_limit)


@router.get("/links/{link_id}", response_model=LinkAnalyticsResponse)
def read_link_analytics(
    link_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    recent_limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> LinkAnalyticsResponse:
    """Return aggregated daily/monthly clicks, breakdowns, and recent click logs."""
    try:
        return get_link_analytics(
            db,
            link_id,
            current_user.id,
            recent_limit=recent_limit,
        )
    except LinkNotFoundError as exc:
        raise AppError(status.HTTP_404_NOT_FOUND, str(exc), "not_found") from exc
    except LinkPermissionError as exc:
        raise AppError(status.HTTP_403_FORBIDDEN, str(exc), "forbidden") from exc
