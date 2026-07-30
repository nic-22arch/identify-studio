from fastapi import APIRouter, Depends

from app.dependencies import get_current_user_id, get_supabase_client
from app.models.dashboard import (
    DashboardResponse,
    EnrollmentLesson,
    EnrollmentModule,
    LessonStatusUpdate,
    ModuleStatusUpdate,
)
from app.services import dashboard_service
from supabase import Client

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardResponse)
def get_dashboard(
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> DashboardResponse:
    return dashboard_service.get_dashboard(client, student_id)


@router.patch("/modules/{enrollment_module_id}", response_model=EnrollmentModule)
def update_module_status(
    enrollment_module_id: str,
    body: ModuleStatusUpdate,
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> EnrollmentModule:
    return dashboard_service.update_module_status(
        client, student_id, enrollment_module_id, body.status
    )


@router.patch("/lessons/{enrollment_lesson_id}", response_model=EnrollmentLesson)
def update_lesson_status(
    enrollment_lesson_id: str,
    body: LessonStatusUpdate,
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> EnrollmentLesson:
    return dashboard_service.update_lesson_status(
        client, student_id, enrollment_lesson_id, body.status
    )
