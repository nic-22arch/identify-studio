from collections.abc import Callable
from functools import lru_cache

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app.config import get_settings
from app.models.auth import Role
from supabase import Client, create_client

bearer_scheme = HTTPBearer()


class CurrentUser(BaseModel):
    id: str
    role: Role


@lru_cache
def _get_client() -> Client:
    settings = get_settings()
    return create_client(settings.supabase_url, settings.supabase_anon_key)


def get_supabase_client() -> Client:
    return _get_client()


@lru_cache
def _get_admin_client() -> Client:
    settings = get_settings()
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


def get_supabase_admin_client() -> Client:
    """Service-role client for privileged operations (e.g. scoping a logout to one session)."""
    return _get_admin_client()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    client: Client = Depends(get_supabase_client),
) -> CurrentUser:
    try:
        response = client.auth.get_user(credentials.credentials)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token."
        ) from exc
    if response is None or response.user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token.")

    role = response.user.user_metadata.get("role")
    try:
        return CurrentUser(id=response.user.id, role=Role(role))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="User has no valid role assigned."
        ) from exc


def get_current_user_id(current_user: CurrentUser = Depends(get_current_user)) -> str:
    return current_user.id


def require_role(*roles: Role) -> Callable[[CurrentUser], CurrentUser]:
    def _check(current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions."
            )
        return current_user

    return _check
