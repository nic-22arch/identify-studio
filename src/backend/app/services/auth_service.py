import logging
import sys

from fastapi import HTTPException, status

from app.models.auth import Role
from supabase import Client, create_client

logger = logging.getLogger(__name__)

_EMAIL_NOT_VERIFIED_MESSAGE = (
    "Please verify your email before logging in. Check your inbox for the confirmation link."
)


def _is_email_not_confirmed(exc: Exception) -> bool:
    """True when Supabase rejected a sign-in only because the email is unconfirmed.

    With email confirmation enabled, Supabase refuses sign-in for an unconfirmed
    account with an error (code ``email_not_confirmed``) instead of returning the
    user, so the ``email_confirmed_at`` check in ``login_user`` is never reached.
    Supabase only reports this after the password has been verified, so it does
    not reveal whether an arbitrary email is registered.
    """
    if getattr(exc, "code", None) == "email_not_confirmed":
        return True
    return "email not confirmed" in str(exc).lower()


def register_user(
    client: Client,
    admin_client: Client,
    email: str,
    password: str,
    full_name: str,
    role: Role,
    parental_consent: bool = False,
    parent_email: str | None = None,
    email_redirect_url: str | None = None,
) -> dict:
    # Mentor/admin self-registration is allowed (ADR-017), but remains
    # pending until an existing administrator approves the account.
    approved = role not in (Role.MENTOR, Role.ADMIN)

    metadata: dict = {"full_name": full_name}
    if role == Role.STUDENT:
        metadata["parental_consent"] = parental_consent
        metadata["parent_email"] = parent_email

    options: dict = {"data": metadata}
    if email_redirect_url:
        options["email_redirect_to"] = email_redirect_url

    try:
        response = client.auth.sign_up(
            {
                "email": email,
                "password": password,
                "options": options,
            }
        )
    except Exception as exc:
        # Full traceback goes to the server log only (never the response).
        # Python version is logged to help diagnose runtime mismatches.
        logger.exception("Supabase sign_up failed (python=%s)", sys.version)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Registration is temporarily unavailable. Please try again later.",
        ) from exc

    if response.user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Registration failed. The email may already be in use.",
        )

    # Assign authorization data through the trusted service-role client.
    try:
        admin_client.auth.admin.update_user_by_id(
            response.user.id,
            {
                "app_metadata": {
                    "role": role.value,
                    "approved": approved,
                }
            },
        )
    except Exception as exc:
        # Never issue a usable token if trusted role assignment fails.
        logger.exception("Supabase admin update_user_by_id failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Your account was created, but its access settings could not be completed. Please contact support.",
        ) from exc

    email_confirmed = response.user.email_confirmed_at is not None
    access_token = response.session.access_token if response.session else ""

    return {
        "access_token": access_token if (approved and email_confirmed) else "",
        "user": {
            "id": response.user.id,
            "email": response.user.email,
            **metadata,
            "role": role.value,
            "approved": approved,
        },
    }


def login_user(client: Client, email: str, password: str) -> dict:
    try:
        response = client.auth.sign_in_with_password(
            {"email": email, "password": password}
        )
    except Exception as exc:
        if _is_email_not_confirmed(exc):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=_EMAIL_NOT_VERIFIED_MESSAGE,
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    if response.user.email_confirmed_at is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=_EMAIL_NOT_VERIFIED_MESSAGE,
        )

    metadata = response.user.user_metadata or {}
    trusted_metadata = response.user.app_metadata or {}
    role = trusted_metadata.get("role")
    approved = trusted_metadata.get("approved", True)

    if role in (Role.MENTOR.value, Role.ADMIN.value) and not approved:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is pending administrator approval.",
        )

    return {
        "access_token": response.session.access_token,
        "user": {
            "id": response.user.id,
            "email": response.user.email,
            **metadata,
            "role": role,
            "approved": approved,
        },
    }

def logout_user(admin_client: Client, access_token: str) -> None:
    try:
        admin_client.auth.admin.sign_out(access_token)
    except Exception as exc:
        logger.exception("Supabase sign_out failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Logout is temporarily unavailable. Please try again later.",
        ) from exc


def request_password_reset(client: Client, email: str, redirect_to: str) -> None:
    try:
        client.auth.reset_password_for_email(email, {"redirect_to": redirect_to})
    except Exception as exc:
        logger.exception("Supabase reset_password_for_email failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password reset is temporarily unavailable. Please try again later.",
        ) from exc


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
