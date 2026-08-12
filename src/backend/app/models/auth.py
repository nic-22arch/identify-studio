from enum import StrEnum

from pydantic import BaseModel, EmailStr, field_validator, model_validator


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
    parental_consent: bool = False
    parent_email: EmailStr | None = None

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

    @model_validator(mode="after")
    def student_requires_parental_consent(self) -> "RegisterRequest":
        # NFR-005: student age range 12–18 requires parental consent + a contact email.
        if self.role == Role.STUDENT and (not self.parental_consent or not self.parent_email):
            raise ValueError(
                "Student registration requires parental_consent=true and parent_email."
            )
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class MessageResponse(BaseModel):
    message: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    access_token: str
    refresh_token: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v
