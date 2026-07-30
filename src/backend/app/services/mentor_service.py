from datetime import datetime, timedelta

from fastapi import HTTPException, status

from app.models.mentor import (
    CreateSessionRequest,
    MentorSession,
    SessionNote,
    SessionStatus,
)
from supabase import Client

SESSION_DURATION_MINUTES = 60


def find_overlap(
    existing_sessions: list[MentorSession],
    mentor_id: str,
    venue: str | None,
    scheduled_at: datetime,
) -> MentorSession | None:
    """Pure conflict check for US-008: prevent double-booking a mentor or venue."""
    window_start = scheduled_at
    window_end = scheduled_at + timedelta(minutes=SESSION_DURATION_MINUTES)

    for session in existing_sessions:
        if session.status == SessionStatus.CANCELLED:
            continue
        same_mentor = session.mentor_id == mentor_id
        same_venue = venue is not None and session.venue == venue
        if not (same_mentor or same_venue):
            continue

        existing_start = session.scheduled_at
        existing_end = existing_start + timedelta(minutes=SESSION_DURATION_MINUTES)
        if window_start < existing_end and existing_start < window_end:
            return session

    return None


def list_sessions(client: Client, mentor_id: str) -> list[MentorSession]:
    response = client.table("mentor_sessions").select("*").eq("mentor_id", mentor_id).execute()
    return [MentorSession(**row) for row in response.data]


def create_session(client: Client, body: CreateSessionRequest) -> MentorSession:
    existing_response = client.table("mentor_sessions").select("*").execute()
    existing_sessions = [MentorSession(**row) for row in existing_response.data]

    conflict = find_overlap(existing_sessions, body.mentor_id, body.venue, body.scheduled_at)
    if conflict is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Mentor or venue already booked for an overlapping session (conflicts with {conflict.id}).",
        )

    response = (
        client.table("mentor_sessions")
        .insert(
            {
                "mentor_id": body.mentor_id,
                "student_id": body.student_id,
                "scheduled_at": body.scheduled_at.isoformat(),
                "venue": body.venue,
            }
        )
        .execute()
    )
    return MentorSession(**response.data[0])


def _get_owned_session(client: Client, session_id: str, mentor_id: str) -> dict:
    response = client.table("mentor_sessions").select("*").eq("id", session_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    session = response.data[0]
    if session["mentor_id"] != mentor_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your session.")
    return session


def complete_session(client: Client, session_id: str, mentor_id: str) -> MentorSession:
    _get_owned_session(client, session_id, mentor_id)
    response = (
        client.table("mentor_sessions").update({"status": "completed"}).eq("id", session_id).execute()
    )
    return MentorSession(**response.data[0])


def add_session_note(client: Client, session_id: str, mentor_id: str, note_text: str) -> SessionNote:
    _get_owned_session(client, session_id, mentor_id)
    response = (
        client.table("session_notes")
        .insert({"session_id": session_id, "mentor_id": mentor_id, "note_text": note_text})
        .execute()
    )
    return SessionNote(**response.data[0])
