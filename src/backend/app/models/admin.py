from pydantic import BaseModel, EmailStr

from app.models.auth import Role


class AdminCreateUserRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: Role


class AdminUpdateUserRequest(BaseModel):
    full_name: str | None = None
    role: Role | None = None


class AdminUserResponse(BaseModel):
    id: str
    email: str
    full_name: str | None = None
    role: Role | None = None
    approved: bool = True


class AdminDashboardSummary(BaseModel):
    user_counts_by_role: dict[str, int]
    total_sessions: int
    upcoming_sessions: int
    pending_quiz_grading: int
    recent_signups: list[AdminUserResponse]
