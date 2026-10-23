from fastapi import HTTPException, status

from app.models.admin import (
    AdminCreateUserRequest,
    AdminUpdateUserRequest,
    AdminUserResponse,
)
from app.models.auth import Role
from supabase import Client


def _to_response(user) -> AdminUserResponse:
    metadata = user.user_metadata or {}
    trusted_metadata = user.app_metadata or {}
    role_value = trusted_metadata.get("role")
    return AdminUserResponse(
        id=user.id,
        email=user.email,
        full_name=metadata.get("full_name"),
        role=Role(role_value) if role_value else None,
        approved=bool(trusted_metadata.get("approved", True)),
    )


def list_users(
    admin_client: Client, role: Role | None = None, pending: bool = False
) -> list[AdminUserResponse]:
    try:
        response = admin_client.auth.admin.list_users()
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    users = [_to_response(user) for user in response]
    if role is not None:
        users = [user for user in users if user.role == role]
    if pending:
        users = [user for user in users if not user.approved]
    return users


def create_user(admin_client: Client, body: AdminCreateUserRequest) -> AdminUserResponse:
    try:
        response = admin_client.auth.admin.create_user(
            {
                "email": body.email,
                "password": body.password,
                "email_confirm": True,
                # An admin created this account directly, so it's approved
                # by construction — the approval gate (ADR-017) only applies
                # to self-registered mentor/admin accounts.
                "user_metadata": {
                    "full_name": body.full_name,
                },
                "app_metadata": {
                    "role": body.role.value,
                    "approved": True,
                },
            }
        )
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return _to_response(response.user)


def update_user(admin_client: Client, user_id: str, body: AdminUpdateUserRequest) -> AdminUserResponse:
    try:
        existing = admin_client.auth.admin.get_user_by_id(user_id)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    metadata = dict(existing.user.user_metadata or {})
    trusted_metadata = dict(existing.user.app_metadata or {})
    updates = {}

    if body.full_name is not None:
        metadata["full_name"] = body.full_name
        updates["user_metadata"] = metadata
    if body.role is not None:
        trusted_metadata["role"] = body.role.value
        updates["app_metadata"] = trusted_metadata

    try:
        response = admin_client.auth.admin.update_user_by_id(user_id, updates)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return _to_response(response.user)


def approve_user(admin_client: Client, user_id: str) -> AdminUserResponse:
    try:
        existing = admin_client.auth.admin.get_user_by_id(user_id)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    trusted_metadata = dict(existing.user.app_metadata or {})
    trusted_metadata["approved"] = True

    try:
        response = admin_client.auth.admin.update_user_by_id(
            user_id, {"app_metadata": trusted_metadata}
        )
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return _to_response(response.user)


def deactivate_user(admin_client: Client, user_id: str) -> None:
    try:
        admin_client.auth.admin.update_user_by_id(user_id, {"ban_duration": "876000h"})
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


def reactivate_user(admin_client: Client, user_id: str) -> None:
    try:
        admin_client.auth.admin.update_user_by_id(user_id, {"ban_duration": "0s"})
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
