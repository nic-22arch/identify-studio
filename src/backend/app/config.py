
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str

    # Must match src/mobile/app.json's `scheme` and be added to the Supabase
    # project's Auth > URL Configuration > Redirect URLs allow list.
    password_reset_redirect_url: str = "identifyhub://reset-password"

    # Where Supabase's confirmation email sends a new user after they click the
    # link, e.g. https://<web-app>/auth/confirmed. Add the exact URL to the
    # Supabase project's Auth > URL Configuration > Redirect URLs allow list.
    # Empty means "use the project's Site URL" (Supabase's default behaviour).
    email_confirmation_redirect_url: str = ""

    cors_origins: list[str] = [
        "http://localhost:3000",
        "http://localhost:8081",
        "http://localhost:19006",
        "http://localhost:5173",  # src/web (mentor dashboard) Vite dev server
    ]

    # MTN MoMo Collections API configuration.
    # Credentials are loaded from the backend environment, never hardcoded.
    mtn_momo_base_url: str = "https://sandbox.momodeveloper.mtn.com"
    mtn_momo_target_environment: str = "sandbox"
    mtn_momo_currency: str = "GHS"
    mtn_momo_collection_subscription_key: str = ""
    mtn_momo_api_user: str = ""
    mtn_momo_api_key: str = ""

    model_config = SettingsConfigDict(
        env_file=_BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra='ignore',
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
