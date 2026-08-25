from pydantic import BaseModel, EmailStr, field_validator


class NotificationPreferences(BaseModel):
    assessment_results: bool = True
    session_reminders: bool = True
    program_updates: bool = False


class UpdateProfileRequest(BaseModel):
    full_name: str | None = None
    phone: str | None = None
    notification_preferences: NotificationPreferences | None = None
    app_lock_enabled: bool | None = None
    expo_push_token: str | None = None
    proceeding_to_shs: bool | None = None


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class ResendConsentRequest(BaseModel):
    parent_email: EmailStr
