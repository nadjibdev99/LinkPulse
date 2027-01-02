"""Public short-link redirection endpoint with Jinja2 visitor error pages."""

from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Request, status
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session

from config import get_settings
from database import get_db
from services.analytics_service import record_click_in_background
from services.link_service import (
    InvalidDestinationError,
    LinkDisabledRedirectError,
    LinkExpiredRedirectError,
    LinkNotFoundError,
    RedirectLoopDetectedError,
    build_short_url,
    resolve_and_consume_link_for_redirect,
)
from utils.errors import AppError

TEMPLATES_DIR = Path(__file__).resolve().parents[1] / "templates"
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))

router = APIRouter(tags=["Public"])


def _extract_client_ip(request: Request) -> str | None:
    """Extract the originating client IP from X-Forwarded-For or the socket peer."""
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        first_hop = forwarded_for.split(",")[0].strip()
        if first_hop:
            return first_hop
    if request.client and request.client.host:
        return request.client.host
    return None


@router.get(
    "/{short_code}",
    response_model=None,
    status_code=status.HTTP_302_FOUND,
    summary="Redirect a short code to its destination URL",
    responses={
        302: {"description": "Redirect to the original destination URL."},
        400: {"description": "Destination URL failed safety validation."},
        404: {"content": {"text/html": {}}, "description": "Link not found HTML."},
        410: {"content": {"text/html": {}}, "description": "Expired/disabled HTML."},
    },
)
def redirect_short_link(
    short_code: str,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Annotated[Session, Depends(get_db)],
) -> RedirectResponse | HTMLResponse:
    """Resolve short_code, enforce limits, log click in background, and redirect."""
    settings = get_settings()
    request_host = request.headers.get("host")
    short_url = build_short_url(short_code)
    context = {
        "short_url": short_url,
        "frontend_url": settings.FRONTEND_URL,
    }

    try:
        link = resolve_and_consume_link_for_redirect(
            db,
            short_code,
            request_host=request_host,
        )
    except LinkNotFoundError:
        return templates.TemplateResponse(
            request=request,
            name="not_found.html",
            context=context,
            status_code=status.HTTP_404_NOT_FOUND,
        )
    except LinkDisabledRedirectError:
        return templates.TemplateResponse(
            request=request,
            name="unavailable.html",
            context=context,
            status_code=status.HTTP_410_GONE,
        )
    except LinkExpiredRedirectError as exc:
        return templates.TemplateResponse(
            request=request,
            name="expired.html",
            context={**context, "reason": exc.reason},
            status_code=status.HTTP_410_GONE,
        )
    except RedirectLoopDetectedError as exc:
        raise AppError(status.HTTP_400_BAD_REQUEST, str(exc), "redirect_loop") from exc
    except InvalidDestinationError as exc:
        raise AppError(status.HTTP_400_BAD_REQUEST, str(exc), "unsafe_url") from exc

    bind = db.get_bind()
    background_tasks.add_task(
        record_click_in_background,
        bind,
        link_id=link.id,
        ip_address=_extract_client_ip(request),
        user_agent=request.headers.get("user-agent"),
        referrer=request.headers.get("referer"),
    )
    return RedirectResponse(
        url=link.original_url,
        status_code=status.HTTP_302_FOUND,
    )
