from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, StringConstraints
from typing_extensions import Annotated


AssessmentType = Literal["core", "shs"]
PaymentStatus = Literal["pending", "approved", "rejected"]

TransactionReference = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=4, max_length=120),
]


class AssessmentPrice(BaseModel):
    assessment_type: AssessmentType
    price_g: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    updated_at: datetime | None = None


class SubmitPaymentRequest(BaseModel):
    assessment_type: AssessmentType
    transaction_reference: TransactionReference


class PaymentRecord(BaseModel):
    id: str
    student_id: str
    assessment_type: AssessmentType
    amount_g: Decimal
    payment_method: Literal["mtn_momo"] = "mtn_momo"
    payment_origin: Literal["manual", "mtn_api"] = "manual"
    currency: str = "GHS"
    provider_reference: str | None = None
    external_id: str | None = None
    transaction_reference: str
    status: PaymentStatus
    submitted_at: datetime
    reviewed_at: datetime | None = None
    reviewed_by: str | None = None
    admin_note: str | None = None


class AdminPriceUpdateRequest(BaseModel):
    price_g: Decimal = Field(gt=0, max_digits=10, decimal_places=2)


class AdminPaymentReviewRequest(BaseModel):
    status: Literal["approved", "rejected"]
    admin_note: str | None = Field(default=None, max_length=500)

class InitiateMomoPaymentRequest(BaseModel):
    assessment_type: AssessmentType
    payer_msisdn: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            min_length=10,
            max_length=15,
            pattern=r"^[0-9]+$",
        ),
    ]
