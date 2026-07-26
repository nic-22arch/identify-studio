from fastapi import HTTPException, status

from app.models.mentor import MentorSession, SessionNote
from supabase import Client


def list_sessions(client: Client, mentor_id: str) -> list[MentorSession]:
    response = client.table("mentor_sessions").select("*").eq("mentor_id", mentor_id).execute()
    return [MentorSession(**row) for row in response.data]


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
