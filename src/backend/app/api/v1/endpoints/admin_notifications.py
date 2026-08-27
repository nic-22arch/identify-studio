from fastapi import APIRouter, Depends

from app.dependencies import CurrentUser, get_supabase_admin_client, require_role
from app.models.auth import Role
from app.models.notification import BroadcastResult, NotificationBroadcastRequest
from app.services import notification_service
from supabase import Client

router = APIRouter(prefix="/admin/notifications", tags=["admin"])


@router.post("/broadcast", response_model=BroadcastResult)
def broadcast_notification(
    body: NotificationBroadcastRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> BroadcastResult:
    recipients_notified = notification_service.broadcast(admin_client, body)
    return BroadcastResult(recipients_notified=recipients_notified)
