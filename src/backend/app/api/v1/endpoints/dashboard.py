from fastapi import APIRouter, Depends

from app.dependencies import get_current_user_id, get_supabase_client
from app.models.dashboard import DashboardResponse
from app.services import dashboard_service
from supabase import Client

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardResponse)
def get_dashboard(
    student_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
) -> DashboardResponse:
    return dashboard_service.get_dashboard(client, student_id)
