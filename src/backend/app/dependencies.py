from collections.abc import Callable
from functools import lru_cache

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app.config import get_settings
from app.models.auth import Role
from supabase import Client, create_client

bearer_scheme = HTTPBearer()
_optional_bearer_scheme = HTTPBearer(auto_error=False)


class CurrentUser(BaseModel):
    id: str
    role: Role


def get_supabase_client(
    credentials: HTTPAuthorizationCredentials | None = Depends(_optional_bearer_scheme),
) -> Client:
    """Anon-key client, built fresh per request (never cached/shared — a shared
    client would leak one caller's session into another's). If the caller sent a
    bearer token, it's attached to PostgREST so `auth.uid()`/`auth.jwt()` resolve
    correctly in RLS policies; endpoints that don't require auth still work
    (Postgres just sees the `anon` role instead of `authenticated`)."""
    settings = get_settings()
    client = create_client(settings.supabase_url, settings.supabase_anon_key)
    if credentials is not None:
        client.postgrest.auth(credentials.credentials)
    return client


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

    # Defect #73 — blocks every protected endpoint, not just login, since a
    # token could already have been issued (or persisted client-side) before
    # this check existed. Mirrors the mentor/admin `approved` gate below.
    if response.user.email_confirmed_at is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email before continuing.",
        )

    metadata = response.user.app_metadata or {}
    role = metadata.get("role")
    try:
        current_user = CurrentUser(id=response.user.id, role=Role(role))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="User has no valid role assigned."
        ) from exc

    # Self-registered mentor/admin accounts stay pending until an existing
    # admin approves them (ADR-017) — blocks every protected endpoint, not
    # just login, since a token could already have been issued at sign-up.
    if current_user.role in (Role.MENTOR, Role.ADMIN) and not metadata.get("approved", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is pending administrator approval.",
        )

    return current_user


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
