from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import DEFAULT_REGION_CENTER, get_settings
from app.db.init_db import init_db
from app.db.seed import seed_database
from app.db.session import SessionLocal

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    if get_settings().auto_seed_demo_data:
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version="0.3.0",
    description=(
        "PartBridge AI backend API (Phase 3: Auth, SQLite Database, Inventory & Requests). "
        "Core features work locally without paid API keys."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.api_v1_prefix)


@app.get("/health", tags=["health"])
def root_health() -> dict[str, object]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.environment,
        "region": DEFAULT_REGION_CENTER["name"],
        "gemini_enabled": settings.gemini_enabled,
    }