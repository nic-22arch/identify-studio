from fastapi import HTTPException, status

from app.models.auth import Role
from supabase import Client


def register_user(
    client: Client,
    email: str,
    password: str,
    full_name: str,
    role: Role,
    parental_consent: bool = False,
    parent_email: str | None = None,
) -> dict:
    metadata: dict = {"full_name": full_name, "role": role.value}
    if role == Role.STUDENT:
        metadata["parental_consent"] = parental_consent
        metadata["parent_email"] = parent_email
    try:
        response = client.auth.sign_up(
            {
                "email": email,
                "password": password,
                "options": {"data": metadata},
            }
        )
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    if response.user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration failed. The email may already be in use.",
        )

    return {
        "access_token": response.session.access_token if response.session else "",
        "user": {"id": response.user.id, "email": response.user.email, **response.user.user_metadata},
    }


def login_user(client: Client, email: str, password: str) -> dict:
    try:
        response = client.auth.sign_in_with_password({"email": email, "password": password})
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    return {
        "access_token": response.session.access_token,
        "user": {"id": response.user.id, "email": response.user.email, **response.user.user_metadata},
    }


def logout_user(admin_client: Client, access_token: str) -> None:
    try:
        admin_client.auth.admin.sign_out(access_token)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
