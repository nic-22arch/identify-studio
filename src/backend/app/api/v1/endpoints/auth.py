from fastapi import APIRouter, Depends, status
from fastapi.security import HTTPAuthorizationCredentials

from app.dependencies import (
    bearer_scheme,
    get_supabase_admin_client,
    get_supabase_client,
)
from app.models.auth import AuthResponse, LoginRequest, MessageResponse, RegisterRequest
from app.services import auth_service
from supabase import Client

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(body: RegisterRequest, client: Client = Depends(get_supabase_client)) -> AuthResponse:
    result = auth_service.register_user(
        client,
        body.email,
        body.password,
        body.full_name,
        body.role,
        body.parental_consent,
        body.parent_email,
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
