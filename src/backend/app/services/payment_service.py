from datetime import UTC, datetime
from decimal import Decimal, InvalidOperation
from uuid import uuid4

from fastapi import HTTPException, status
from postgrest.exceptions import APIError

from app.config import get_settings
from app.models.payment import (
    AdminPaymentReviewRequest,
    AdminPriceUpdateRequest,
    AssessmentPrice,
    InitiateMomoPaymentRequest,
    PaymentRecord,
    SubmitPaymentRequest,
)
from app.services.mtn_momo_service import MtnMomoClient, MtnMomoError
from supabase import Client


def list_prices(admin_client: Client) -> list[AssessmentPrice]:
    response = (
        admin_client.table("assessment_prices")
        .select("assessment_type, price_g, updated_at")
        .execute()
    )
    return [AssessmentPrice.model_validate(row) for row in (response.data or [])]


def get_configured_price(
    admin_client: Client, assessment_type: str
) -> AssessmentPrice:
    response = (
        admin_client.table("assessment_prices")
        .select("assessment_type, price_g, updated_at")
        .eq("assessment_type", assessment_type)
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The price for this assessment has not been configured.",
        )
    return AssessmentPrice.model_validate(response.data[0])


def submit_payment(
    admin_client: Client,
    student_id: str,
    body: SubmitPaymentRequest,
) -> PaymentRecord:
    price = get_configured_price(admin_client, body.assessment_type)

    try:
        response = (
            admin_client.table("assessment_payments")
            .insert(
                {
                    "student_id": student_id,
                    "assessment_type": body.assessment_type,
                    "amount_g": str(price.price_g),
                    "payment_method": "mtn_momo",
                    "transaction_reference": body.transaction_reference,
                    "status": "pending",
                }
            )
            .execute()
        )
    except APIError as exc:
        if getattr(exc, "code", None) == "23505":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="That transaction reference has already been submitted.",
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not submit the payment for review.",
        ) from exc

    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not submit the payment for review.",
        )

    return PaymentRecord.model_validate(response.data[0])


def list_student_payments(
    admin_client: Client, student_id: str
) -> list[PaymentRecord]:
    response = (
        admin_client.table("assessment_payments")
        .select("*")
        .eq("student_id", student_id)
        .order("submitted_at", desc=True)
        .execute()
    )
    return [PaymentRecord.model_validate(row) for row in (response.data or [])]


def list_all_payments(admin_client: Client) -> list[PaymentRecord]:
    response = (
        admin_client.table("assessment_payments")
        .select("*")
        .order("submitted_at", desc=True)
        .limit(200)
        .execute()
    )
    return [PaymentRecord.model_validate(row) for row in (response.data or [])]


def update_price(
    admin_client: Client,
    admin_id: str,
    assessment_type: str,
    body: AdminPriceUpdateRequest,
) -> AssessmentPrice:
    response = (
        admin_client.table("assessment_prices")
        .upsert(
            {
                "assessment_type": assessment_type,
                "price_g": str(body.price_g),
                "updated_at": datetime.now(UTC).isoformat(),
                "updated_by": admin_id,
            },
            on_conflict="assessment_type",
        )
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not update the assessment price.",
        )
    return AssessmentPrice.model_validate(response.data[0])


def review_payment(
    admin_client: Client,
    payment_id: str,
    admin_id: str,
    body: AdminPaymentReviewRequest,
) -> PaymentRecord:
    existing = (
        admin_client.table("assessment_payments")
        .select("id, status, payment_origin")
        .eq("id", payment_id)
        .execute()
    )
    if not existing.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment record not found.",
        )
    if existing.data[0].get("payment_origin", "manual") == "mtn_api":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "MTN API payments must be verified with the provider "
                "and cannot be approved through manual review."
            ),
        )

    if existing.data[0]["status"] != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This payment has already been reviewed.",
        )

    response = (
        admin_client.table("assessment_payments")
        .update(
            {
                "status": body.status,
                "reviewed_at": datetime.now(UTC).isoformat(),
                "reviewed_by": admin_id,
                "admin_note": body.admin_note,
            }
        )
        .eq("id", payment_id)
        .eq("status", "pending")
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This payment has already been reviewed.",
        )
    return PaymentRecord.model_validate(response.data[0])


def initiate_momo_payment(
    admin_client: Client,
    student_id: str,
    body: InitiateMomoPaymentRequest,
) -> PaymentRecord:
    """Create a pending payment and request payment from MTN MoMo."""
    price = get_configured_price(admin_client, body.assessment_type)
    settings = get_settings()
    currency = settings.mtn_momo_currency

    if (
        not isinstance(currency, str)
        or len(currency) != 3
        or not currency.isalpha()
        or currency != currency.upper()
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The configured payment currency is invalid.",
        )

    reference_id = str(uuid4())
    external_id = f"IDENTIFY-{body.assessment_type.upper()}-{uuid4().hex[:12]}"

    try:
        inserted = (
            admin_client.table("assessment_payments")
            .insert(
                {
                    "student_id": student_id,
                    "assessment_type": body.assessment_type,
                    "amount_g": str(price.price_g),
                    "payment_method": "mtn_momo",
                    "payment_origin": "mtn_api",
                    "currency": currency,
                    "provider_reference": reference_id,
                    "external_id": external_id,
                    "transaction_reference": reference_id,
                    "status": "pending",
                }
            )
            .execute()
        )
    except APIError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not create the payment record.",
        ) from exc

    if not inserted.data:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not create the payment record.",
        )

    payment = PaymentRecord.model_validate(inserted.data[0])

    try:
        MtnMomoClient(settings).request_to_pay(
            reference_id=reference_id,
            external_id=external_id,
            amount=price.price_g,
            currency=currency,
            payer_msisdn=body.payer_msisdn,
        )
    except (MtnMomoError, ValueError) as exc:
        # Keep the record pending: a timeout does not prove MTN rejected it.
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                "MTN did not confirm the payment request. The payment "
                "record remains pending; check your payment list before "
                "trying again."
            ),
        ) from exc

    except Exception as exc:
        # Unexpected provider failures are ambiguous; leave payment pending.
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                "MTN did not confirm the payment request. The payment "
                "record remains pending; check your payment list before "
                "trying again."
            ),
        ) from exc

    return payment


def check_momo_payment_status(
    admin_client: Client,
    student_id: str,
    payment_id: str,
) -> PaymentRecord:
    """Check MTN status and approve only an exact, confirmed payment."""
    response = (
        admin_client.table("assessment_payments")
        .select("*")
        .eq("id", payment_id)
        .eq("student_id", student_id)
        .execute()
    )
    if not response.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment record not found.",
        )

    row = response.data[0]
    if row.get("payment_origin", "manual") != "mtn_api":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This payment is not an MTN API payment.",
        )

    payment = PaymentRecord.model_validate(row)
    if payment.status != "pending":
        return payment

    if not payment.provider_reference:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The payment has no provider reference.",
        )

    try:
        provider_result = MtnMomoClient(get_settings()).get_payment_status(
            payment.provider_reference
        )
    except MtnMomoError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not retrieve payment status from MTN.",
        ) from exc

    provider_status = str(provider_result.get("status", "")).upper()
    updates = {}

    if provider_status == "SUCCESSFUL":
        try:
            actual_amount = Decimal(str(provider_result.get("amount", "")))
            expected_amount = Decimal(str(payment.amount_g))
        except (InvalidOperation, ValueError):
            actual_amount = None
            expected_amount = payment.amount_g

        actual_currency = provider_result.get("currency")
        if (
            actual_amount is not None
            and actual_amount.is_finite()
            and actual_amount == expected_amount
            and actual_currency == payment.currency
        ):
            updates = {
                "status": "approved",
                "reviewed_at": datetime.now(UTC).isoformat(),
                "admin_note": "Verified automatically with MTN MoMo.",
            }
        else:
            # A reported success with mismatched details needs reconciliation;
            # do not reject a payment that may have reached the customer account.
            updates = {
                "admin_note": (
                    "MTN reported success, but amount or currency requires "
                    "manual reconciliation."
                ),
            }
    elif provider_status in {"FAILED", "REJECTED"}:
        updates = {
            "status": "rejected",
            "reviewed_at": datetime.now(UTC).isoformat(),
            "admin_note": "MTN reported that the payment failed.",
        }

    if not updates:
        return payment

    updated = (
        admin_client.table("assessment_payments")
        .update(updates)
        .eq("id", payment_id)
        .eq("student_id", student_id)
        .eq("status", "pending")
        .execute()
    )
    if updated.data:
        return PaymentRecord.model_validate(updated.data[0])

    # Another request may have finalized it concurrently. Read the final state.
    latest = (
        admin_client.table("assessment_payments")
        .select("*")
        .eq("id", payment_id)
        .eq("student_id", student_id)
        .execute()
    )
    if latest.data:
        return PaymentRecord.model_validate(latest.data[0])

    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Could not retrieve the updated payment record.",
    )
