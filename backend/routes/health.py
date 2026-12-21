"""Health check HTTP endpoint."""

from fastapi import APIRouter

router = APIRouter(tags=["Health"])


@router.get("/health", summary="API health check")
def health_check() -> dict[str, str]:
    """Lightweight health endpoint (does not touch DB) for Render cold starts."""
    return {"status": "ok"}
