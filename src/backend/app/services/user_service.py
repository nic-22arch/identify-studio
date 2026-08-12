from fastapi import HTTPException, status

from app.services.auth_service import login_user
from supabase import Client

AVATAR_BUCKET = "avatars"


def _user_dict(user) -> dict:
    return {"id": user.id, "email": user.email, **(user.user_metadata or {})}


def get_profile(admin_client: Client, user_id: str) -> dict:
    try:
        response = admin_client.auth.admin.get_user_by_id(user_id)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    if response.user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return _user_dict(response.user)


def update_profile(admin_client: Client, user_id: str, patch: dict) -> dict:
    # Supabase's admin update replaces user_metadata wholesale rather than
    # merging, so the current metadata has to be fetched and merged by hand.
    current = get_profile(admin_client, user_id)
    metadata = {k: v for k, v in current.items() if k not in ("id", "email")}
    metadata.update(patch)
    try:
        response = admin_client.auth.admin.update_user_by_id(user_id, {"user_metadata": metadata})
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    return _user_dict(response.user)


def change_password(
    client: Client,
    admin_client: Client,
    user_id: str,
    current_password: str,
    new_password: str,
) -> None:
    profile = get_profile(admin_client, user_id)
    login_user(client, profile["email"], current_password)  # raises 401 on mismatch
    try:
        admin_client.auth.admin.update_user_by_id(user_id, {"password": new_password})
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


def delete_account(admin_client: Client, user_id: str) -> None:
    try:
        admin_client.auth.admin.delete_user(user_id)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


def upload_avatar(admin_client: Client, user_id: str, file_bytes: bytes, content_type: str) -> dict:
    path = f"{user_id}/avatar"
    try:
        admin_client.storage.from_(AVATAR_BUCKET).upload(
            path, file_bytes, {"content-type": content_type, "upsert": "true"}
        )
        avatar_url = admin_client.storage.from_(AVATAR_BUCKET).get_public_url(path)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    return update_profile(admin_client, user_id, {"avatar_url": avatar_url})


def resend_consent_email(admin_client: Client, parent_email: str, student_name: str) -> None:
    """Workaround: Supabase Auth has no purpose-built consent email. This reuses
    the admin invite-by-email flow to notify the parent/guardian — the email
    they receive is Supabase's generic invite template, not a tailored
    consent request.
    """
    try:
        admin_client.auth.admin.invite_user_by_email(
            parent_email, {"data": {"role": "parent", "student_name": student_name}}
        )
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
