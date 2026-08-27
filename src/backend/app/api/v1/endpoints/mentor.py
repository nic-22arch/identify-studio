from fastapi import APIRouter, Depends, status

from app.dependencies import CurrentUser, get_supabase_client, require_role
from app.models.auth import Role
from app.models.dashboard import DashboardResponse
from app.models.mentor import (
    ManagedStudent,
    MentorDashboardSummary,
    MentorSession,
    SessionNote,
    SessionNoteRequest,
)
from app.models.quiz import GradeSubmissionRequest, QuizSubmission
from app.services import dashboard_service, mentor_service, quiz_service
from supabase import Client

router = APIRouter(prefix="/mentor", tags=["mentor"])


@router.get("/students", response_model=list[ManagedStudent])
def list_my_students(
    current_user: CurrentUser = Depends(require_role(Role.MENTOR)),
    client: Client = Depends(get_supabase_client),
) -> list[ManagedStudent]:
    return mentor_service.list_managed_students(client, current_user.id)


@router.get("/students/{student_id}/dashboard", response_model=DashboardResponse)
def get_student_dashboard(
    student_id: str,
    current_user: CurrentUser = Depends(require_role(Role.MENTOR)),
    client: Client = Depends(get_supabase_client),
) -> DashboardResponse:
    mentor_service.assert_mentor_linked_to_student(client, current_user.id, student_id)
    return dashboard_service.get_dashboard(client, student_id)


@router.get("/dashboard", response_model=MentorDashboardSummary)
def get_mentor_dashboard(
    current_user: CurrentUser = Depends(require_role(Role.MENTOR)),
    client: Client = Depends(get_supabase_client),
) -> MentorDashboardSummary:
    return mentor_service.get_mentor_dashboard(client, current_user.id)


@router.get("/submissions", response_model=list[QuizSubmission])
def list_grading_queue(
    status: str | None = None,
    current_user: CurrentUser = Depends(require_role(Role.MENTOR)),
    client: Client = Depends(get_supabase_client),
) -> list[QuizSubmission]:
    return quiz_service.list_submissions_for_mentor(client, current_user.id, status)


@router.post("/submissions/{submission_id}/grade", response_model=QuizSubmission)
def grade_submission(
    submission_id: str,
    body: GradeSubmissionRequest,
    current_user: CurrentUser = Depends(require_role(Role.MENTOR)),
    client: Client = Depends(get_supabase_client),
) -> QuizSubmission:
    return quiz_service.grade_submission(client, submission_id, current_user.id, body)


@router.get("/sessions", response_model=list[MentorSession])
def list_my_sessions(
    current_user: CurrentUser = Depends(require_role(Role.MENTOR)),
    client: Client = Depends(get_supabase_client),
) -> list[MentorSession]:
    return mentor_service.list_sessions(client, current_user.id)


@router.post("/sessions/{session_id}/complete", response_model=MentorSession)
def complete_session(
    session_id: str,
    current_user: CurrentUser = Depends(require_role(Role.MENTOR)),
    client: Client = Depends(get_supabase_client),
) -> MentorSession:
    return mentor_service.complete_session(client, session_id, current_user.id)


@router.post(
    "/sessions/{session_id}/notes", response_model=SessionNote, status_code=status.HTTP_201_CREATED
)
def add_note(
    session_id: str,
    body: SessionNoteRequest,
    current_user: CurrentUser = Depends(require_role(Role.MENTOR)),
    client: Client = Depends(get_supabase_client),
) -> SessionNote:
    return mentor_service.add_session_note(client, session_id, current_user.id, body.note_text)


@router.get("/sessions/{session_id}/notes", response_model=list[SessionNote])
def list_notes(
    session_id: str,
    current_user: CurrentUser = Depends(require_role(Role.MENTOR)),
    client: Client = Depends(get_supabase_client),
) -> list[SessionNote]:
    return mentor_service.list_notes_for_session(client, session_id, current_user.id)
