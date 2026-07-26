from functools import lru_cache

from supabase import Client, create_client

from app.config import get_settings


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
