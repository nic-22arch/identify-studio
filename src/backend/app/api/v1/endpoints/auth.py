from fastapi import APIRouter, Depends, status
from fastapi.security import HTTPAuthorizationCredentials

from app.config import Settings, get_settings
from app.dependencies import (
    bearer_scheme,
    get_supabase_admin_client,
    get_supabase_client,
)
from app.models.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    ResetPasswordRequest,
)
from app.services import auth_service
from supabase import Client

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(
    body: RegisterRequest,
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
    settings: Settings = Depends(get_settings),
) -> AuthResponse:
    result = auth_service.register_user(
        client,
        admin_client,
        body.email,
        body.password,
        body.full_name,
        body.role,
        body.parental_consent,
        body.parent_email,
        settings.email_confirmation_redirect_url or None,
    )
    return AuthResponse(**result)


@router.post("/login", response_model=AuthResponse)
def login(body: LoginRequest, client: Client = Depends(get_supabase_client)) -> AuthResponse:
    result = auth_service.login_user(client, body.email, body.password)
    return AuthResponse(**result)


@router.post("/logout", response_model=MessageResponse)
def logout(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> MessageResponse:
    auth_service.logout_user(admin_client, credentials.credentials)
    return MessageResponse(message="Successfully logged out.")


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(
    body: ForgotPasswordRequest,
    client: Client = Depends(get_supabase_client),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    auth_service.request_password_reset(client, body.email, settings.password_reset_redirect_url)
    # Generic message regardless of whether the email is registered, matching
    # Supabase's own anti-enumeration behavior for this endpoint.
    return MessageResponse(
        message="If an account exists for that email, a password reset link has been sent."
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    body: ResetPasswordRequest,
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    auth_service.confirm_password_reset(
        settings.supabase_url,
        settings.supabase_anon_key,
        body.access_token,
        body.refresh_token,
        body.new_password,
    )
    return MessageResponse(message="Your password has been reset. You can now log in.")
