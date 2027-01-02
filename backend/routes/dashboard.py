"""User dashboard endpoint (`/api/dashboard`)."""

from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from routes.auth import get_current_user
from schemas.click import DashboardResponse, PeriodDays
from services.analytics_service import get_user_dashboard

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get(
    "",
    response_model=DashboardResponse,
    summary="Get user dashboard KPIs, time series, and recent links",
)
def read_dashboard(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    period: PeriodDays = 7,
) -> DashboardResponse:
    """Return overview KPIs, status counts, daily click series, and 5 recent links."""
    return get_user_dashboard(db, current_user.id, period=period)
