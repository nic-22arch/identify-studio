from pydantic import BaseModel


class ParentLinkRequest(BaseModel):
    parent_id: str
    student_id: str


class LinkedStudent(BaseModel):
    student_id: str
    linked_at: str
