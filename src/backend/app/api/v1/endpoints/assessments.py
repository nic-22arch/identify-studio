from fastapi import APIRouter, Depends, status

from app.dependencies import (
    get_current_user_id,
    get_supabase_admin_client,
    get_supabase_client,
)
from app.models.assessment import (
    AssessmentResult,
    CurrentAttempt,
    Question,
    SubmitAnswersRequest,
)
from app.services import assessment_service
from supabase import Client

router = APIRouter(prefix="/assessments", tags=["assessments"])


@router.get("/questions", response_model=list[Question])
def get_questions(client: Client = Depends(get_supabase_client)) -> list[Question]:
    return assessment_service.list_questions(client)


@router.post("", status_code=status.HTTP_201_CREATED)
def start_assessment(
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> dict:
    return assessment_service.start_attempt(admin_client, student_id)


@router.get("/current", response_model=CurrentAttempt)
def get_current_attempt(
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> CurrentAttempt:
    return assessment_service.get_current_attempt(client, student_id)


@router.get("/latest-result", response_model=AssessmentResult | None)
def get_latest_result(
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> AssessmentResult | None:
    return assessment_service.get_latest_result(client, student_id)


@router.post("/{attempt_id}/answers", status_code=status.HTTP_204_NO_CONTENT)
def submit_answers(
    attempt_id: str,
    body: SubmitAnswersRequest,
    client: Client = Depends(get_supabase_client),
) -> None:
    assessment_service.submit_answers(client, attempt_id, body.answers)


@router.post("/{attempt_id}/submit", response_model=AssessmentResult)
def submit_assessment(
    attempt_id: str,
    client: Client = Depends(get_supabase_client),
) -> AssessmentResult:
    return assessment_service.finalize_attempt(client, attempt_id)


@router.get("/{attempt_id}/result", response_model=AssessmentResult)
def get_assessment_result(
    attempt_id: str,
    client: Client = Depends(get_supabase_client),
) -> AssessmentResult:
    return assessment_service.get_result(client, attempt_id)
