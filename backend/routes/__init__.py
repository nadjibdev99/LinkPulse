"""API route handlers package."""

from routes.admin import router as admin_router
from routes.analytics import router as analytics_router
from routes.auth import router as auth_router
from routes.auth import spec_router as spec_auth_router
from routes.dashboard import router as dashboard_router
from routes.health import router as health_router
from routes.links import router as links_router
from routes.links import spec_router as spec_links_router
from routes.redirect import router as redirect_router

__all__ = [
    "admin_router",
    "analytics_router",
    "auth_router",
    "dashboard_router",
    "health_router",
    "links_router",
    "redirect_router",
    "spec_auth_router",
    "spec_links_router",
]
