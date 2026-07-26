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
