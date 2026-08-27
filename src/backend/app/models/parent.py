from pydantic import BaseModel


class ParentLinkRequest(BaseModel):
    parent_id: str
    student_id: str


class LinkedStudent(BaseModel):
    student_id: str
    linked_at: str


class ParentLink(BaseModel):
    id: str
    parent_id: str
    student_id: str
    created_at: str


class ParentLinkUpdateRequest(BaseModel):
    student_id: str


class AssignedMentor(BaseModel):
    id: str
    full_name: str | None = None
    email: str | None = None
