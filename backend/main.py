"""FastAPI application entry point for LinkPulse."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import get_settings
from routes import (
    admin_router,
    analytics_router,
    auth_router,
    dashboard_router,
    health_router,
    links_router,
    redirect_router,
    spec_auth_router,
    spec_links_router,
)
from utils.errors import register_exception_handlers

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    description="URL Shortener & Campaign Analytics Backend API",
    version="0.2.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

register_exception_handlers(app)

# Restrict cross-origin requests strictly to configured frontend URLs.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

# Primary REST API routes (Section 9 specification).
app.include_router(health_router)
app.include_router(spec_auth_router)
app.include_router(spec_links_router)
app.include_router(dashboard_router)
app.include_router(admin_router)

# Legacy `/api/v1` aliases kept for backward compatibility (hidden from Swagger).
app.include_router(auth_router)
app.include_router(links_router)
app.include_router(analytics_router)

# Register catch-all short-code redirect last so API/docs routes take priority.
app.include_router(redirect_router)
