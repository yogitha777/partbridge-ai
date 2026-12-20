from fastapi import APIRouter

from app.api.v1.routes import analytics, auth, factories, health, inventory, requests

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(factories.router)
api_router.include_router(inventory.router)
api_router.include_router(requests.router)
api_router.include_router(analytics.router)