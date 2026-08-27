from pydantic import BaseModel, model_validator

from app.models.auth import Role


class Notification(BaseModel):
    id: str
    event_type: str
    message: str
    created_at: str
    read_at: str | None = None


class SessionReminderJobResult(BaseModel):
    reminders_sent: int


class MarkAllReadResult(BaseModel):
    marked: int


class NotificationBroadcastRequest(BaseModel):
    message: str
    user_id: str | None = None
    role: Role | None = None

    @model_validator(mode="after")
    def _at_most_one_target(self) -> "NotificationBroadcastRequest":
        if self.user_id is not None and self.role is not None:
            raise ValueError("Specify at most one of user_id or role, not both.")
        return self


class BroadcastResult(BaseModel):
    recipients_notified: int
