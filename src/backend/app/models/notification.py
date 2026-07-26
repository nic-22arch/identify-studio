from pydantic import BaseModel


class Notification(BaseModel):
    id: str
    event_type: str
    message: str
    created_at: str
    read_at: str | None = None
