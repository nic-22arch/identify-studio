from fastapi import APIRouter, Depends

from app.dependencies import get_current_user_id, get_supabase_client
from app.models.notification import MarkAllReadResult, Notification
from app.services import notification_service
from supabase import Client

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=list[Notification])
def list_my_notifications(
    user_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> list[Notification]:
    return notification_service.list_notifications(client, user_id)


@router.patch("/{notification_id}/read", response_model=Notification)
def mark_notification_read(
    notification_id: str,
    user_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> Notification:
    return notification_service.mark_read(client, user_id, notification_id)


@router.post("/read-all", response_model=MarkAllReadResult)
def mark_all_notifications_read(
    user_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> MarkAllReadResult:
    return MarkAllReadResult(marked=notification_service.mark_all_read(client, user_id))
