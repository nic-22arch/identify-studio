from fastapi import HTTPException, status

from app.models.auth import Role
from supabase import Client, create_client


def register_user(
    client: Client,
    email: str,
    password: str,
    full_name: str,
    role: Role,
    parental_consent: bool = False,
    parent_email: str | None = None,
) -> dict:
    # Mentor/admin self-registration is allowed (ADR-017, supersedes ADR-007's
    # blanket restriction) but stays pending until an existing admin approves
    # it — see `approved` check in `login_user` and `dependencies.get_current_user`.
    approved = role not in (Role.MENTOR, Role.ADMIN)
    metadata: dict = {"full_name": full_name, "role": role.value, "approved": approved}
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

    access_token = response.session.access_token if response.session else ""
    return {
        # A pending account gets no usable token, even though Supabase may
        # have issued one on sign-up — it can't be used until approved.
        "access_token": access_token if approved else "",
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

    metadata = response.user.user_metadata
    role = metadata.get("role")
    if role in (Role.MENTOR.value, Role.ADMIN.value) and not metadata.get("approved", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is pending administrator approval.",
        )

    return {
        "access_token": response.session.access_token,
        "user": {"id": response.user.id, "email": response.user.email, **metadata},
    }


def logout_user(admin_client: Client, access_token: str) -> None:
    try:
        admin_client.auth.admin.sign_out(access_token)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


def request_password_reset(client: Client, email: str, redirect_to: str) -> None:
    try:
        client.auth.reset_password_for_email(email, {"redirect_to": redirect_to})
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


def confirm_password_reset(
    supabase_url: str,
    supabase_anon_key: str,
    access_token: str,
    refresh_token: str,
    new_password: str,
) -> None:
    # A fresh, request-scoped client — never the shared cached one — because
    # set_session mutates that client's session state, which would leak this
    # recovery session into other requests sharing the cached instance.
    client = create_client(supabase_url, supabase_anon_key)
    try:
        client.auth.set_session(access_token, refresh_token)
        client.auth.update_user({"password": new_password})
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This reset link is invalid or has expired. Please request a new one.",
        ) from exc
