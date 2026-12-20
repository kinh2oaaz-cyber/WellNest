"""v1 API router, including all versioned endpoints."""

from fastapi import APIRouter

router = APIRouter(prefix="/v1", tags=["v1"])