from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin_content,
    admin_dashboard,
    admin_notifications,
    admin_users,
    assessments,
    assignments,
    auth,
    dashboard,
    health,
    mentor,
    notifications,
    parent,
    quizzes,
    shs_assessment,
    skills,
    users,
    payments,
)

router = APIRouter(prefix="/api/v1")
router.include_router(payments.router)
router.include_router(health.router)
router.include_router(auth.router)
router.include_router(users.router)
router.include_router(assessments.router)
router.include_router(shs_assessment.router)
router.include_router(dashboard.router)
router.include_router(parent.router)
router.include_router(mentor.router)
router.include_router(admin_users.router)
router.include_router(admin_content.router)
router.include_router(admin_dashboard.router)
router.include_router(notifications.router)
router.include_router(admin_notifications.router)
router.include_router(skills.router)
router.include_router(quizzes.router)
router.include_router(assignments.router)
