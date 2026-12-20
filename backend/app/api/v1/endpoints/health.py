"""Health check endpoint for the API."""

from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("", name="health_check")
async def health_check():
    """Root health check returning service status."""
    return {
        "status": "ok",
        "service": "wellnest-backend",
        "message": "WellNest backend is running",
    }