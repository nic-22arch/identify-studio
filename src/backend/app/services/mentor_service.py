from datetime import UTC, datetime, timedelta

from fastapi import HTTPException, status

from app.models.mentor import (
    CreateSessionRequest,
    ManagedStudent,
    MentorDashboardSummary,
    MentorLink,
    MentorSession,
    SessionNote,
    SessionStatus,
    UpdateSessionRequest,
)
from app.services import notification_service, quiz_service
from supabase import Client

SESSION_DURATION_MINUTES = 60  # default duration for sessions that don't specify one


def find_overlap(
    existing_sessions: list[MentorSession],
    mentor_id: str,
    venue: str | None,
    scheduled_at: datetime,
    duration_minutes: int = SESSION_DURATION_MINUTES,
) -> MentorSession | None:
    """Pure conflict check for US-008: prevent double-booking a mentor or venue."""
    window_start = scheduled_at
    window_end = scheduled_at + timedelta(minutes=duration_minutes)

    for session in existing_sessions:
        if session.status == SessionStatus.CANCELLED:
            continue
        same_mentor = session.mentor_id == mentor_id
        same_venue = venue is not None and session.venue == venue
        if not (same_mentor or same_venue):
            continue

        existing_start = session.scheduled_at
        existing_end = existing_start + timedelta(minutes=session.duration_minutes)
        if window_start < existing_end and existing_start < window_end:
            return session

    return None


def list_sessions(client: Client, mentor_id: str) -> list[MentorSession]:
    response = client.table("mentor_sessions").select("*").eq("mentor_id", mentor_id).execute()
    return [MentorSession(**row) for row in response.data]


def create_session(client: Client, body: CreateSessionRequest) -> MentorSession:
    existing_response = client.table("mentor_sessions").select("*").execute()
    existing_sessions = [MentorSession(**row) for row in existing_response.data]

    conflict = find_overlap(
        existing_sessions, body.mentor_id, body.venue, body.scheduled_at, body.duration_minutes
    )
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
                "duration_minutes": body.duration_minutes,
            }
        )
        .execute()
    )
    return MentorSession(**response.data[0])


def _get_session(client: Client, session_id: str) -> dict:
    response = client.table("mentor_sessions").select("*").eq("id", session_id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found.")
    return response.data[0]


def update_session(
    client: Client, session_id: str, body: UpdateSessionRequest
) -> MentorSession:
    session = _get_session(client, session_id)
    updates: dict = {}
    new_scheduled_at = body.scheduled_at or datetime.fromisoformat(session["scheduled_at"])
    new_venue = body.venue if body.venue is not None else session["venue"]
    new_duration = (
        body.duration_minutes if body.duration_minutes is not None else session["duration_minutes"]
    )

    if body.scheduled_at is not None or body.venue is not None or body.duration_minutes is not None:
        all_sessions_response = client.table("mentor_sessions").select("*").execute()
        others = [MentorSession(**row) for row in all_sessions_response.data if row["id"] != session_id]
        conflict = find_overlap(others, session["mentor_id"], new_venue, new_scheduled_at, new_duration)
        if conflict is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Mentor or venue already booked (conflicts with {conflict.id}).",
            )
        if body.scheduled_at is not None:
            updates["scheduled_at"] = body.scheduled_at.isoformat()
        if body.venue is not None:
            updates["venue"] = body.venue
        if body.duration_minutes is not None:
            updates["duration_minutes"] = body.duration_minutes

    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update.")

    response = (
        client.table("mentor_sessions").update(updates).eq("id", session_id).execute()
    )
    notification_service.notify(
        client,
        session["mentor_id"],
        "session_rescheduled",
        f"Session {session_id} was rescheduled by an administrator.",
    )
    notification_service.notify(
        client,
        session["student_id"],
        "session_rescheduled",
        f"Your session {session_id} was rescheduled.",
    )
    return MentorSession(**response.data[0])


def cancel_session(client: Client, session_id: str) -> None:
    session = _get_session(client, session_id)
    client.table("mentor_sessions").update({"status": SessionStatus.CANCELLED.value}).eq(
        "id", session_id
    ).execute()
    notification_service.notify(
        client,
        session["mentor_id"],
        "session_cancelled",
        f"Session {session_id} was cancelled by an administrator.",
    )
    notification_service.notify(
        client,
        session["student_id"],
        "session_cancelled",
        f"Your session {session_id} was cancelled.",
    )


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


def list_notes_for_session(client: Client, session_id: str, mentor_id: str) -> list[SessionNote]:
    _get_owned_session(client, session_id, mentor_id)
    response = (
        client.table("session_notes")
        .select("*")
        .eq("session_id", session_id)
        .order("created_at")
        .execute()
    )
    return [SessionNote(**row) for row in response.data]


def list_notes_for_session_admin(client: Client, session_id: str) -> list[SessionNote]:
    _get_session(client, session_id)
    response = (
        client.table("session_notes")
        .select("*")
        .eq("session_id", session_id)
        .order("created_at")
        .execute()
    )
    return [SessionNote(**row) for row in response.data]


def create_link(client: Client, mentor_id: str, student_id: str) -> dict:
    response = (
        client.table("mentor_links")
        .insert({"mentor_id": mentor_id, "student_id": student_id})
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Could not create mentor link."
        )
    return response.data[0]


def list_all_links(client: Client) -> list[MentorLink]:
    response = client.table("mentor_links").select("*").execute()
    return [MentorLink(**row) for row in response.data]


def update_link(client: Client, link_id: str, student_id: str) -> MentorLink:
    response = (
        client.table("mentor_links")
        .update({"student_id": student_id})
        .eq("id", link_id)
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Mentor link not found.")
    return MentorLink(**response.data[0])


def delete_link(client: Client, link_id: str) -> None:
    client.table("mentor_links").delete().eq("id", link_id).execute()


def list_managed_students(client: Client, mentor_id: str) -> list[ManagedStudent]:
    response = client.table("mentor_links").select("*").eq("mentor_id", mentor_id).execute()
    return [
        ManagedStudent(student_id=row["student_id"], linked_at=str(row["created_at"]))
        for row in response.data
    ]


def assert_mentor_linked_to_student(client: Client, mentor_id: str, student_id: str) -> None:
    response = (
        client.table("mentor_links")
        .select("id")
        .eq("mentor_id", mentor_id)
        .eq("student_id", student_id)
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This student is not linked to your account.",
        )


def get_mentor_dashboard(client: Client, mentor_id: str) -> MentorDashboardSummary:
    links_response = client.table("mentor_links").select("id").eq("mentor_id", mentor_id).execute()
    sessions_response = (
        client.table("mentor_sessions")
        .select("scheduled_at")
        .eq("mentor_id", mentor_id)
        .eq("status", SessionStatus.SCHEDULED.value)
        .execute()
    )
    now = datetime.now(UTC)
    upcoming_count = sum(
        1
        for row in sessions_response.data
        if datetime.fromisoformat(row["scheduled_at"]) >= now
    )

    return MentorDashboardSummary(
        managed_student_count=len(links_response.data),
        pending_grading_count=quiz_service.count_pending_submissions_for_mentor(client, mentor_id),
        upcoming_session_count=upcoming_count,
    )
