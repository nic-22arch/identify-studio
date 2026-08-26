from fastapi import APIRouter, Depends, Query, status

from app.dependencies import CurrentUser, get_supabase_admin_client, require_role
from app.models.admin import (
    AdminCreateUserRequest,
    AdminUpdateUserRequest,
    AdminUserResponse,
)
from app.models.auth import Role
from app.services import admin_user_service
from supabase import Client

router = APIRouter(prefix="/admin/users", tags=["admin"])


@router.get("", response_model=list[AdminUserResponse])
def list_users(
    role: Role | None = Query(default=None),
    pending: bool = Query(default=False),
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> list[AdminUserResponse]:
    return admin_user_service.list_users(admin_client, role, pending)


@router.post("", response_model=AdminUserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    body: AdminCreateUserRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> AdminUserResponse:
    return admin_user_service.create_user(admin_client, body)


@router.patch("/{user_id}", response_model=AdminUserResponse)
def update_user(
    user_id: str,
    body: AdminUpdateUserRequest,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> AdminUserResponse:
    return admin_user_service.update_user(admin_client, user_id, body)


@router.post("/{user_id}/approve", response_model=AdminUserResponse)
def approve_user(
    user_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> AdminUserResponse:
    return admin_user_service.approve_user(admin_client, user_id)


@router.post("/{user_id}/deactivate", status_code=status.HTTP_204_NO_CONTENT)
def deactivate_user(
    user_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> None:
    admin_user_service.deactivate_user(admin_client, user_id)


@router.post("/{user_id}/reactivate", status_code=status.HTTP_204_NO_CONTENT)
def reactivate_user(
    user_id: str,
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> None:
    admin_user_service.reactivate_user(admin_client, user_id)
