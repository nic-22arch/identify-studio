from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel


class SessionStatus(StrEnum):
    SCHEDULED = "scheduled"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class CreateSessionRequest(BaseModel):
    mentor_id: str
    student_id: str
    scheduled_at: datetime
    venue: str | None = None
    duration_minutes: int = 60


class UpdateSessionRequest(BaseModel):
    scheduled_at: datetime | None = None
    venue: str | None = None
    duration_minutes: int | None = None


class MentorSession(BaseModel):
    id: str
    mentor_id: str
    student_id: str
    scheduled_at: datetime
    venue: str | None = None
    duration_minutes: int = 60
    status: SessionStatus


class SessionNoteRequest(BaseModel):
    note_text: str


class SessionNote(BaseModel):
    id: str
    session_id: str
    mentor_id: str
    note_text: str
    created_at: str


class MentorLinkRequest(BaseModel):
    mentor_id: str
    student_id: str


class MentorLink(BaseModel):
    id: str
    mentor_id: str
    student_id: str
    created_at: str


class MentorLinkUpdateRequest(BaseModel):
    student_id: str


class ManagedStudent(BaseModel):
    student_id: str
    linked_at: str


class MentorDashboardSummary(BaseModel):
    managed_student_count: int
    pending_grading_count: int
    upcoming_session_count: int
