from datetime import UTC, datetime

from app.models.admin import AdminDashboardSummary
from app.services import admin_user_service
from supabase import Client

RECENT_SIGNUPS_LIMIT = 5


def get_admin_dashboard(client: Client, admin_client: Client) -> AdminDashboardSummary:
    users = admin_user_service.list_users(admin_client)
    counts_by_role: dict[str, int] = {}
    for user in users:
        role_value = user.role.value if user.role else "unassigned"
        counts_by_role[role_value] = counts_by_role.get(role_value, 0) + 1
    recent_signups = list(reversed(users))[:RECENT_SIGNUPS_LIMIT]

    sessions_response = client.table("mentor_sessions").select("scheduled_at, status").execute()
    now = datetime.now(UTC)
    upcoming_sessions = sum(
        1
        for row in sessions_response.data
        if row["status"] == "scheduled" and datetime.fromisoformat(row["scheduled_at"]) >= now
    )

    pending_response = (
        client.table("quiz_submissions").select("id").eq("status", "submitted").execute()
    )

    return AdminDashboardSummary(
        user_counts_by_role=counts_by_role,
        total_sessions=len(sessions_response.data),
        upcoming_sessions=upcoming_sessions,
        pending_quiz_grading=len(pending_response.data),
        recent_signups=recent_signups,
    )
