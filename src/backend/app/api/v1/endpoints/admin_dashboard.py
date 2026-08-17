from fastapi import APIRouter, Depends

from app.dependencies import (
    CurrentUser,
    get_supabase_admin_client,
    get_supabase_client,
    require_role,
)
from app.models.admin import AdminDashboardSummary
from app.models.auth import Role
from app.services import admin_dashboard_service
from supabase import Client

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/dashboard", response_model=AdminDashboardSummary)
def get_admin_dashboard(
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> AdminDashboardSummary:
    return admin_dashboard_service.get_admin_dashboard(client, admin_client)
