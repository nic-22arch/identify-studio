from enum import StrEnum

from pydantic import BaseModel, EmailStr, field_validator


class Role(StrEnum):
    STUDENT = "student"
    PARENT = "parent"
    MENTOR = "mentor"
    ADMIN = "admin"


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: Role

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v

    @field_validator("role")
    @classmethod
    def role_must_be_self_registrable(cls, v: Role) -> Role:
        if v not in (Role.STUDENT, Role.PARENT):
            raise ValueError(
                "Only student and parent accounts can self-register; "
                "mentor and admin accounts are created by an administrator."
            )
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class MessageResponse(BaseModel):
    message: str
