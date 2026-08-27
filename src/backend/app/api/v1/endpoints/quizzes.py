from fastapi import APIRouter, Depends, status

from app.dependencies import (
    CurrentUser,
    get_current_user_id,
    get_supabase_client,
    require_role,
)
from app.models.auth import Role
from app.models.quiz import Quiz, QuizSubmission, SubmitQuizRequest
from app.services import quiz_service
from supabase import Client

router = APIRouter(prefix="/quizzes", tags=["quizzes"])


@router.get("/lesson/{lesson_id}", response_model=list[Quiz])
def list_quizzes_for_lesson(
    lesson_id: str,
    client: Client = Depends(get_supabase_client),
) -> list[Quiz]:
    return quiz_service.list_quizzes(client, lesson_id)


@router.post(
    "/{quiz_id}/attempts", response_model=QuizSubmission, status_code=status.HTTP_201_CREATED
)
def start_attempt(
    quiz_id: str,
    _student: CurrentUser = Depends(require_role(Role.STUDENT)),
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> QuizSubmission:
    return quiz_service.start_attempt(client, quiz_id, student_id)


@router.patch("/attempts/{submission_id}/submit", response_model=QuizSubmission)
def submit_attempt(
    submission_id: str,
    body: SubmitQuizRequest,
    _student: CurrentUser = Depends(require_role(Role.STUDENT)),
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> QuizSubmission:
    return quiz_service.submit_attempt(client, submission_id, student_id, body)


@router.get("/submissions/me", response_model=list[QuizSubmission])
def list_my_submissions(
    _student: CurrentUser = Depends(require_role(Role.STUDENT)),
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> list[QuizSubmission]:
    return quiz_service.list_my_submissions(client, student_id)
