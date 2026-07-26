from enum import StrEnum

from pydantic import BaseModel


class SessionStatus(StrEnum):
    SCHEDULED = "scheduled"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class MentorSession(BaseModel):
    id: str
    mentor_id: str
    student_id: str
    scheduled_at: str
    venue: str | None = None
    status: SessionStatus


class SessionNoteRequest(BaseModel):
    note_text: str


class SessionNote(BaseModel):
    id: str
    session_id: str
    mentor_id: str
    note_text: str
    created_at: str
