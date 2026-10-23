from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client

from app.dependencies import (
    CurrentUser,
    get_current_user,
    get_supabase_admin_client,
    require_role,
)
from app.models.auth import Role
from app.models.payment import (
    AdminPaymentReviewRequest,
    AdminPriceUpdateRequest,
    AssessmentPrice,
    InitiateMomoPaymentRequest,
    PaymentRecord,
    SubmitPaymentRequest,
)
from app.services import payment_service

router = APIRouter(prefix="/payments", tags=["payments"])


@router.get("/prices", response_model=list[AssessmentPrice])
def get_prices(
    _user: CurrentUser = Depends(get_current_user),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> list[AssessmentPrice]:
    return payment_service.list_prices(admin_client)


@router.post("", response_model=PaymentRecord, status_code=status.HTTP_201_CREATED)
def submit_payment(
    body: SubmitPaymentRequest,
    student: CurrentUser = Depends(require_role(Role.STUDENT)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> PaymentRecord:
    return payment_service.submit_payment(admin_client, student.id, body)


@router.post(
    "/momo/initiate",
    response_model=PaymentRecord,
    status_code=status.HTTP_201_CREATED,
)
def initiate_momo_payment(
    body: InitiateMomoPaymentRequest,
    student: CurrentUser = Depends(require_role(Role.STUDENT)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> PaymentRecord:
    return payment_service.initiate_momo_payment(
        admin_client, student.id, body
    )


@router.get(
    "/momo/{payment_id}/status",
    response_model=PaymentRecord,
)
def get_momo_payment_status(
    payment_id: str,
    student: CurrentUser = Depends(require_role(Role.STUDENT)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> PaymentRecord:
    return payment_service.check_momo_payment_status(
        admin_client, student.id, payment_id
    )


@router.get("/mine", response_model=list[PaymentRecord])
def get_my_payments(
    student: CurrentUser = Depends(require_role(Role.STUDENT)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> list[PaymentRecord]:
    return payment_service.list_student_payments(admin_client, student.id)


@router.get("/admin/all", response_model=list[PaymentRecord])
def get_all_payments(
    _admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> list[PaymentRecord]:
    return payment_service.list_all_payments(admin_client)


@router.put("/admin/prices/{assessment_type}", response_model=AssessmentPrice)
def set_assessment_price(
    assessment_type: Literal["core", "shs"],
    body: AdminPriceUpdateRequest,
    admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> AssessmentPrice:
    return payment_service.update_price(
        admin_client, admin.id, assessment_type, body
    )


@router.post(
    "/admin/{payment_id}/review",
    response_model=PaymentRecord,
)
def review_payment(
    payment_id: str,
    body: AdminPaymentReviewRequest,
    admin: CurrentUser = Depends(require_role(Role.ADMIN)),
    admin_client: Client = Depends(get_supabase_admin_client),
) -> PaymentRecord:
    return payment_service.review_payment(
        admin_client, payment_id, admin.id, body
    )
