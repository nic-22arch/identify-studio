from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.dependencies import (
    get_current_user_id,
    get_supabase_admin_client,
    get_supabase_client,
)
from app.models.auth import MessageResponse
from app.models.user import (
    ChangePasswordRequest,
    ResendConsentRequest,
    UpdateProfileRequest,
)
from app.services import user_service
from supabase import Client

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me")
def get_me(
    user_id: str = Depends(get_current_user_id),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> dict:
    return user_service.get_profile(admin_client, user_id)


@router.patch("/me")
def update_me(
    body: UpdateProfileRequest,
    user_id: str = Depends(get_current_user_id),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> dict:
    # exclude_unset propagates into nested models too, so a partial
    # notification_preferences payload would otherwise drop the other two
    # flags. If the client touched the field at all, store the fully
    # defaulted object rather than just the keys they happened to send.
    patch = body.model_dump(exclude_unset=True)
    if body.notification_preferences is not None:
        patch["notification_preferences"] = body.notification_preferences.model_dump()
    return user_service.update_profile(admin_client, user_id, patch)


@router.post("/me/password", response_model=MessageResponse)
def change_password(
    body: ChangePasswordRequest,
    user_id: str = Depends(get_current_user_id),
    client: Client = Depends(get_supabase_client),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> MessageResponse:
    user_service.change_password(client, admin_client, user_id, body.current_password, body.new_password)
    return MessageResponse(message="Password updated.")


@router.delete("/me", response_model=MessageResponse)
def delete_me(
    user_id: str = Depends(get_current_user_id),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> MessageResponse:
    user_service.delete_account(admin_client, user_id)
    return MessageResponse(message="Account deleted.")


@router.post("/me/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    user_id: str = Depends(get_current_user_id),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> dict:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File must be an image.")
    contents = await file.read()
    return user_service.upload_avatar(admin_client, user_id, contents, file.content_type)


@router.post("/me/resend-consent", response_model=MessageResponse)
def resend_consent(
    body: ResendConsentRequest,
    user_id: str = Depends(get_current_user_id),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> MessageResponse:
    profile = user_service.get_profile(admin_client, user_id)
    user_service.resend_consent_email(
        admin_client, body.parent_email, profile.get("full_name") or "your student"
    )
    return MessageResponse(message="Consent request sent.")
