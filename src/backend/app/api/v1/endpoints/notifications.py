from fastapi import APIRouter, Depends

from app.dependencies import get_current_user_id, get_supabase_client
from app.models.notification import Notification
from app.services import notification_service
from supabase import Client

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=list[Notification])
def list_my_notifications(
    user_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> list[Notification]:
    return notification_service.list_notifications(client, user_id)
