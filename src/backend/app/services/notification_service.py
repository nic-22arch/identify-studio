from app.models.notification import Notification
from supabase import Client


def notify(client: Client, user_id: str, event_type: str, message: str) -> None:
    client.table("notifications").insert(
        {"user_id": user_id, "event_type": event_type, "message": message}
    ).execute()
    _send_push_placeholder(user_id, event_type, message)
    _send_email_placeholder(user_id, event_type, message)


def _send_push_placeholder(user_id: str, event_type: str, message: str) -> None:
    """No-op — pending Expo push provider selection (ADR-012)."""


def _send_email_placeholder(user_id: str, event_type: str, message: str) -> None:
    """No-op — pending email provider selection (ADR-012)."""


def list_notifications(client: Client, user_id: str) -> list[Notification]:
    response = (
        client.table("notifications")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return [Notification(**row) for row in response.data]
