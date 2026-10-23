from fastapi import APIRouter, Depends, status

from app.dependencies import (
    get_current_user_id,
    get_supabase_admin_client,
    get_supabase_client,
)
from app.models.shs_assessment import (
    SHSAssessmentResult,
    SHSCurrentAttempt,
    SHSQuestion,
    SHSSubmitAnswersRequest,
)
from app.services import shs_assessment_service
from supabase import Client

router = APIRouter(prefix="/shs-assessment", tags=["shs-assessment"])


@router.get("/questions", response_model=list[SHSQuestion])
def get_questions(client: Client = Depends(get_supabase_client)) -> list[SHSQuestion]:
    return shs_assessment_service.list_questions(client)


@router.post("", status_code=status.HTTP_201_CREATED)
def start_assessment(
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> dict:
    return shs_assessment_service.start_attempt(admin_client, student_id)


@router.get("/current", response_model=SHSCurrentAttempt)
def get_current_attempt(
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> SHSCurrentAttempt:
    return shs_assessment_service.get_current_attempt(client, student_id)


@router.get("/latest-result", response_model=SHSAssessmentResult | None)
def get_latest_result(
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> SHSAssessmentResult | None:
    return shs_assessment_service.get_latest_result(client, student_id)


@router.post("/{attempt_id}/answers", status_code=status.HTTP_204_NO_CONTENT)
def submit_answers(
    attempt_id: str,
    body: SHSSubmitAnswersRequest,
    client: Client = Depends(get_supabase_client),
) -> None:
    shs_assessment_service.submit_answers(client, attempt_id, body.answers)


@router.post("/{attempt_id}/submit", response_model=SHSAssessmentResult)
def submit_assessment(
    attempt_id: str,
    client: Client = Depends(get_supabase_client),
) -> SHSAssessmentResult:
    return shs_assessment_service.finalize_attempt(client, attempt_id)


@router.get("/{attempt_id}/result", response_model=SHSAssessmentResult)
def get_assessment_result(
    attempt_id: str,
    client: Client = Depends(get_supabase_client),
) -> SHSAssessmentResult:
    return shs_assessment_service.get_result(client, attempt_id)
