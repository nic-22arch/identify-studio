from fastapi import APIRouter, Depends, status

from app.dependencies import CurrentUser, get_supabase_client, require_role
from app.models.auth import Role
from app.models.mentor import MentorSession, SessionNote, SessionNoteRequest
from app.services import mentor_service
from supabase import Client

router = APIRouter(prefix="/mentor", tags=["mentor"])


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
