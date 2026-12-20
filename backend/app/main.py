"""WellNest FastAPI application."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1.auth import router as auth_router
from app.api.v1.dashboard import router as dashboard_router
from app.api.v1.moods import router as moods_router
from app.api.v1.habits import router as habits_router
from app.api.v1.articles import router as articles_router
from app.api.v1.ai import router as ai_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.endpoints.health import router as health_router


app = FastAPI(
    title="WellNest API",
    version="1.0.0",
    description="WellNest — AI-powered healthcare and wellness platform",
)


# CORS middleware - restrict to configured origins.
# Credentials are enabled, so a wildcard origin is never allowed: an empty or
# misconfigured list simply disables cross-origin access instead of opening it.
allowed_origins = [
    origin.strip()
    for origin in (settings.ALLOWED_ORIGINS or "").split(",")
    if origin.strip() and origin.strip() != "*"
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_headers(request, call_next):
    """Add conservative security headers to every response."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
    response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
    response.headers.setdefault("Content-Security-Policy", "frame-ancestors 'none'")
    if settings.APP_ENV == "production":
        response.headers.setdefault(
            "Strict-Transport-Security", "max-age=31536000; includeSubDomains"
        )
    return response


# Include v1 API routes
app.include_router(auth_router, prefix="/api/v1")
app.include_router(dashboard_router, prefix="/api/v1")
app.include_router(moods_router, prefix="/api/v1")
app.include_router(habits_router, prefix="/api/v1")
app.include_router(articles_router, prefix="/api/v1")
app.include_router(ai_router, prefix="/api/v1")
app.include_router(analytics_router, prefix="/api/v1")
app.include_router(health_router, prefix="/api/v1")


@app.get("/api/v1/users/me", tags=["users"])
def get_current_user():
    """Get the current authenticated user's permitted profile information."""
    return {
        "message": "User endpoint - authentication required",
        "detail": "This endpoint requires a valid access_token cookie",
    }


@app.get("/api/v1/health", tags=["health"])
async def health_check():
    """Health check endpoint returning service status."""
    return {
        "status": "ok",
        "service": "wellnest-backend",
        "message": "WellNest backend is running",
    }


@app.get("/", include_in_schema=False)
async def root():
    """Root endpoint returning basic info."""
    return {
        "message": "WellNest API",
        "version": "1.0.0",
        "docs": "/docs",
    }