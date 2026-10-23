
import re
from decimal import Decimal, InvalidOperation
from typing import Any
from uuid import UUID

import httpx

from app.config import Settings, get_settings


class MtnMomoError(Exception):
    """Raised when an MTN MoMo API operation fails safely."""


class MtnMomoClient:
    """Server-side client for the MTN MoMo Collections API."""

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self.base_url = self.settings.mtn_momo_base_url.rstrip("/")
        self.timeout = 20.0

    def _subscription_headers(self) -> dict[str, str]:
        key = self.settings.mtn_momo_collection_subscription_key
        if not key:
            raise MtnMomoError("MTN MoMo subscription key is not configured.")

        return {
            "Ocp-Apim-Subscription-Key": key,
        }

    def get_access_token(self) -> str:
        """Request a short-lived access token using the API user and key."""
        api_user = self.settings.mtn_momo_api_user
        api_key = self.settings.mtn_momo_api_key

        if not api_user or not api_key:
            raise MtnMomoError("MTN MoMo API credentials are not configured.")

        try:
            response = httpx.post(
                f"{self.base_url}/collection/token/",
                headers=self._subscription_headers(),
                auth=(api_user, api_key),
                timeout=self.timeout,
            )
            response.raise_for_status()
            token_response = response.json()
            if not isinstance(token_response, dict):
                raise MtnMomoError(
                    "MTN MoMo returned an invalid token response."
                )
            token = token_response.get("access_token")

            if not isinstance(token, str) or not token:
                raise MtnMomoError("MTN MoMo returned no access token.")

            return token
        except MtnMomoError:
            raise
        except (httpx.HTTPError, ValueError) as exc:
            raise MtnMomoError(
                "Could not obtain an MTN MoMo access token."
            ) from exc

    def request_to_pay(
        self,
        *,
        reference_id: str,
        external_id: str,
        amount: Decimal | str,
        currency: str,
        payer_msisdn: str,
        payer_message: str = "IDENTIFY assessment payment",
        payee_note: str = "IDENTIFY assessment payment",
    ) -> None:
        """Initiate a payment. Acceptance is not proof of successful payment."""
        try:
            UUID(reference_id)
        except (ValueError, AttributeError) as exc:
            raise ValueError("reference_id must be a valid UUID.") from exc

        try:
            parsed_amount = Decimal(str(amount))
        except (InvalidOperation, ValueError) as exc:
            raise ValueError("amount must be a valid positive decimal.") from exc

        if not parsed_amount.is_finite() or parsed_amount <= 0:
            raise ValueError("amount must be a valid positive decimal.")

        if not re.fullmatch(r"[A-Z]{3}", currency):
            raise ValueError("currency must be a three-letter uppercase code.")

        if not payer_msisdn or not payer_msisdn.isdigit():
            raise ValueError("payer_msisdn must contain digits only.")

        token = self.get_access_token()

        payload = {
            "amount": format(parsed_amount, "f"),
            "currency": currency,
            "externalId": external_id,
            "payer": {
                "partyIdType": "MSISDN",
                "partyId": payer_msisdn,
            },
            "payerMessage": payer_message[:160],
            "payeeNote": payee_note[:160],
        }

        headers = {
            **self._subscription_headers(),
            "Authorization": f"Bearer {token}",
            "X-Reference-Id": reference_id,
            "X-Target-Environment": (
                self.settings.mtn_momo_target_environment
            ),
            "Content-Type": "application/json",
        }

        try:
            response = httpx.post(
                f"{self.base_url}/collection/v1_0/requesttopay",
                headers=headers,
                json=payload,
                timeout=self.timeout,
            )
            # MTN normally responds 202 when the request is accepted.
            # The final payment outcome must be checked separately.
            if response.status_code != 202:
                response.raise_for_status()
                raise MtnMomoError(
                    "MTN MoMo did not accept the payment request."
                )
        except MtnMomoError:
            raise
        except httpx.HTTPError as exc:
            raise MtnMomoError(
                "Could not submit the MTN MoMo payment request."
            ) from exc

    def get_payment_status(self, reference_id: str) -> dict[str, Any]:
        """Retrieve the current status for an MTN payment reference."""
        try:
            UUID(reference_id)
        except (ValueError, AttributeError) as exc:
            raise ValueError("reference_id must be a valid UUID.") from exc

        token = self.get_access_token()
        headers = {
            **self._subscription_headers(),
            "Authorization": f"Bearer {token}",
            "X-Target-Environment": (
                self.settings.mtn_momo_target_environment
            ),
        }

        try:
            response = httpx.get(
                f"{self.base_url}/collection/v1_0/requesttopay/"
                f"{reference_id}",
                headers=headers,
                timeout=self.timeout,
            )
            response.raise_for_status()
            result = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise MtnMomoError(
                "Could not retrieve the MTN MoMo payment status."
            ) from exc

        if not isinstance(result, dict) or not isinstance(
            result.get("status"), str
        ):
            raise MtnMomoError("MTN MoMo returned an invalid status response.")

        return result

    def verify_successful_payment(
        self,
        *,
        reference_id: str,
        expected_amount: Decimal | str,
        expected_currency: str,
    ) -> dict[str, Any]:
        """Accept success only when status, amount and currency match."""
        result = self.get_payment_status(reference_id)

        try:
            actual_amount = Decimal(str(result.get("amount")))
            required_amount = Decimal(str(expected_amount))
        except (InvalidOperation, ValueError) as exc:
            raise MtnMomoError(
                "MTN MoMo returned an invalid payment amount."
            ) from exc

        if result.get("status") != "SUCCESSFUL":
            raise MtnMomoError(
                "The MTN MoMo payment is not confirmed successful."
            )

        if not actual_amount.is_finite() or actual_amount != required_amount:
            raise MtnMomoError(
                "The MTN MoMo payment amount does not match."
            )

        if result.get("currency") != expected_currency:
            raise MtnMomoError(
                "The MTN MoMo payment currency does not match."
            )

        return result
