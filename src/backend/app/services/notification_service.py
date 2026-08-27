import os
import smtplib
from datetime import UTC, datetime, timedelta
from email.message import EmailMessage

import httpx
from fastapi import HTTPException, status

from app import dependencies
from app.models.notification import Notification, NotificationBroadcastRequest
from supabase import Client

# Provider choice (see ADR-012): Expo push (the mobile app is already Expo, and
# Expo's push API needs no account/API key for basic sends — just a per-device
# token) and SMTP for email (works with any provider — Gmail, SendGrid's SMTP
# relay, Mailtrap, etc. — without committing to one vendor's API). Both are
# best-effort: a delivery failure must never break the caller's request, since
# the in-app `notifications` row (the part every UI actually reads today) is
# already written by the time either is attempted.
_EVENT_TITLES: dict[str, str] = {
    "assessment_scored": "Your assessment was scored",
    "shs_assessment_scored": "Your SHS Course Pathway result is ready",
    "enrollment_created": "You've been enrolled",
    "quiz_graded": "Your quiz was graded",
    "assignment_graded": "Your assignment was graded",
    "session_rescheduled": "Session rescheduled",
    "session_cancelled": "Session cancelled",
    "session_reminder": "Upcoming session reminder",
    "admin_broadcast": "Announcement from IDENTIFY Studio",
}

# Maps an event_type to the NotificationPreferences flag (app/models/user.py)
# that gates it. Event types with no entry here are always sent.
_EVENT_PREFERENCE_MAP: dict[str, str] = {
    "assessment_scored": "assessment_results",
    "shs_assessment_scored": "assessment_results",
    "quiz_graded": "assessment_results",
    "assignment_graded": "assessment_results",
    "enrollment_created": "program_updates",
    "session_rescheduled": "session_reminders",
    "session_cancelled": "session_reminders",
    "session_reminder": "session_reminders",
}


def notify(client: Client, user_id: str, event_type: str, message: str) -> None:
    client.table("notifications").insert(
        {"user_id": user_id, "event_type": event_type, "message": message}
    ).execute()
    _send_push(user_id, event_type, message)
    _send_email(user_id, event_type, message)


def _get_recipient_profile(user_id: str) -> dict | None:
    # Needs the service-role client regardless of who's calling notify() (an
    # admin rescheduling a session notifies a mentor and student who aren't
    # the caller) — built directly rather than via FastAPI's Depends since
    # notify() isn't request-scoped. Tests patch `app.dependencies.get_supabase_admin_client`.
    try:
        admin_client = dependencies.get_supabase_admin_client()
        response = admin_client.auth.admin.get_user_by_id(user_id)
    except Exception:
        return None
    if response.user is None:
        return None
    return {"email": response.user.email, **(response.user.user_metadata or {})}


def _preference_allows(profile: dict, event_type: str) -> bool:
    preference_key = _EVENT_PREFERENCE_MAP.get(event_type)
    if preference_key is None:
        return True
    preferences = profile.get("notification_preferences") or {}
    return preferences.get(preference_key, True)


def _post_expo_push(token: str, event_type: str, message: str) -> None:
    httpx.post(
        "https://exp.host/--/api/v2/push/send",
        json={
            "to": token,
            "title": _EVENT_TITLES.get(event_type, "IDENTIFY Studio"),
            "body": message,
        },
        headers={"accept": "application/json", "content-type": "application/json"},
        timeout=5.0,
    )


def _send_push(user_id: str, event_type: str, message: str) -> None:
    profile = _get_recipient_profile(user_id)
    if profile is None or not _preference_allows(profile, event_type):
        return
    token = profile.get("expo_push_token")
    if not token:
        return
    try:
        _post_expo_push(token, event_type, message)
    except Exception:
        pass


def _send_smtp_email(to_email: str, event_type: str, message: str) -> None:
    email = EmailMessage()
    email["Subject"] = _EVENT_TITLES.get(event_type, "IDENTIFY Studio notification")
    email["From"] = os.environ.get("SMTP_FROM_EMAIL", "no-reply@identifyhub.app")
    email["To"] = to_email
    email.set_content(message)

    host = os.environ["SMTP_HOST"]
    port = int(os.environ.get("SMTP_PORT", "587"))
    username = os.environ.get("SMTP_USERNAME")
    password = os.environ.get("SMTP_PASSWORD")

    with smtplib.SMTP(host, port, timeout=5) as server:
        server.starttls()
        if username and password:
            server.login(username, password)
        server.send_message(email)


def _send_email(user_id: str, event_type: str, message: str) -> None:
    if not os.environ.get("SMTP_HOST"):
        return  # email provider not configured — treated as disabled, not an error
    profile = _get_recipient_profile(user_id)
    if profile is None or not profile.get("email") or not _preference_allows(profile, event_type):
        return
    try:
        _send_smtp_email(profile["email"], event_type, message)
    except Exception:
        pass


def send_upcoming_session_reminders(admin_client: Client, window_minutes: int = 60) -> int:
    """Notifies mentor + student for every scheduled session starting within
    `window_minutes` that hasn't been reminded yet. This backend has no cron of
    its own (see ADR-012) — meant to be invoked periodically by an external
    scheduler (e.g. Vercel Cron) hitting `POST /admin/jobs/session-reminders`."""
    now = datetime.now(UTC)
    window_end = now + timedelta(minutes=window_minutes)
    response = (
        admin_client.table("mentor_sessions").select("*").eq("status", "scheduled").execute()
    )

    reminders_sent = 0
    for row in response.data:
        if row.get("reminder_sent_at"):
            continue
        scheduled_at = datetime.fromisoformat(row["scheduled_at"])
        if not (now <= scheduled_at <= window_end):
            continue

        notify(
            admin_client,
            row["mentor_id"],
            "session_reminder",
            f"Reminder: you have a session coming up at {row['scheduled_at']}.",
        )
        notify(
            admin_client,
            row["student_id"],
            "session_reminder",
            f"Reminder: your session is coming up at {row['scheduled_at']}.",
        )
        admin_client.table("mentor_sessions").update({"reminder_sent_at": now.isoformat()}).eq(
            "id", row["id"]
        ).execute()
        reminders_sent += 1

    return reminders_sent


def list_notifications(client: Client, user_id: str) -> list[Notification]:
    response = (
        client.table("notifications")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return [Notification(**row) for row in response.data]


def mark_read(client: Client, user_id: str, notification_id: str) -> Notification:
    response = (
        client.table("notifications")
        .update({"read_at": datetime.now(UTC).isoformat()})
        .eq("id", notification_id)
        .eq("user_id", user_id)
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    return Notification(**response.data[0])


def mark_all_read(client: Client, user_id: str) -> int:
    response = (
        client.table("notifications")
        .update({"read_at": datetime.now(UTC).isoformat()})
        .eq("user_id", user_id)
        .execute()
    )
    return len(response.data)


def broadcast(admin_client: Client, body: NotificationBroadcastRequest) -> int:
    # Local import avoids a module-level cycle risk between the two services.
    from app.services import admin_user_service

    if body.user_id is not None:
        recipient_ids = [body.user_id]
    else:
        recipient_ids = [
            user.id for user in admin_user_service.list_users(admin_client, body.role)
        ]

    for recipient_id in recipient_ids:
        notify(admin_client, recipient_id, "admin_broadcast", body.message)

    return len(recipient_ids)
