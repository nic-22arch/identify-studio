from fastapi import APIRouter

from app.api.v1.endpoints import assessments, auth, dashboard, health

router = APIRouter(prefix="/api/v1")
router.include_router(health.router)
router.include_router(auth.router)
router.include_router(assessments.router)
router.include_router(dashboard.router)
