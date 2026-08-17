from fastapi import APIRouter, Depends, status

from app.dependencies import CurrentUser, get_supabase_client, require_role
from app.models.auth import Role
from app.models.dashboard import DashboardResponse
from app.models.parent import LinkedStudent, ParentLinkRequest
from app.models.quiz import QuizSubmission
from app.services import dashboard_service, parent_service, quiz_service
from supabase import Client

router = APIRouter(tags=["parent"])


@router.post("/admin/parent-links", status_code=status.HTTP_201_CREATED)
def create_parent_link(
    body: ParentLinkRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
) -> dict:
    return parent_service.create_link(client, body.parent_id, body.student_id)


@router.get("/parent/students", response_model=list[LinkedStudent])
def list_my_students(
    current_user: CurrentUser = Depends(require_role(Role.PARENT)),
    client: Client = Depends(get_supabase_client),
) -> list[LinkedStudent]:
    return parent_service.list_linked_students(client, current_user.id)


@router.get("/parent/students/{student_id}/dashboard", response_model=DashboardResponse)
def get_student_dashboard(
    student_id: str,
    current_user: CurrentUser = Depends(require_role(Role.PARENT)),
    client: Client = Depends(get_supabase_client),
) -> DashboardResponse:
    parent_service.assert_parent_linked_to_student(client, current_user.id, student_id)
    return dashboard_service.get_dashboard(client, student_id)


@router.get("/parent/students/{student_id}/quizzes", response_model=list[QuizSubmission])
def get_student_quiz_grades(
    student_id: str,
    current_user: CurrentUser = Depends(require_role(Role.PARENT)),
    client: Client = Depends(get_supabase_client),
) -> list[QuizSubmission]:
    parent_service.assert_parent_linked_to_student(client, current_user.id, student_id)
    return quiz_service.list_latest_submissions_for_student(client, student_id)
