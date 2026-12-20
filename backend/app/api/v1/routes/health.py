from fastapi import APIRouter

from app.core.config import DEFAULT_REGION_CENTER, get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check() -> dict[str, object]:
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.environment,
        "region": DEFAULT_REGION_CENTER["name"],
        "gemini_enabled": settings.gemini_enabled,
    }