from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel


class CreateAssignmentRequest(BaseModel):
    title: str
    instructions: str | None = None
    rubric: str | None = None
    due_date: datetime
    student_ids: list[str]


class Assignment(BaseModel):
    id: str
    mentor_id: str
    title: str
    instructions: str | None = None
    rubric: str | None = None
    due_date: datetime
    created_at: str


class AssignmentTarget(BaseModel):
    id: str
    assignment_id: str
    student_id: str
    created_at: str


class AssignmentAttachment(BaseModel):
    id: str
    assignment_id: str
    file_name: str
    content_type: str | None = None
    uploaded_at: str
    url: str  # computed at read time via a short-lived signed URL, not stored


class AssignmentDetail(Assignment):
    targets: list[AssignmentTarget]
    attachments: list[AssignmentAttachment]


class AssignmentSubmissionStatus(StrEnum):
    SUBMITTED = "submitted"
    GRADED = "graded"


class SubmissionAttachment(BaseModel):
    id: str
    submission_id: str
    file_name: str
    content_type: str | None = None
    uploaded_at: str
    url: str


class AssignmentSubmission(BaseModel):
    id: str
    assignment_id: str
    student_id: str
    status: AssignmentSubmissionStatus
    score: float | None = None
    feedback: str | None = None
    graded_by: str | None = None
    submitted_at: str
    graded_at: str | None = None


class GradeAssignmentRequest(BaseModel):
    score: float
    feedback: str | None = None
