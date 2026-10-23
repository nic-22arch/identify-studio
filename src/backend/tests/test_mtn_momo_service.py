from decimal import Decimal
from unittest.mock import Mock
from uuid import uuid4

import httpx
import pytest

from app.config import Settings
from app.services.mtn_momo_service import MtnMomoClient, MtnMomoError


def make_client():
    settings = Settings.model_construct(
        mtn_momo_base_url="https://sandbox.momodeveloper.mtn.com",
        mtn_momo_target_environment="sandbox",
        mtn_momo_collection_subscription_key="test-subscription-key",
        mtn_momo_api_user="test-api-user",
        mtn_momo_api_key="test-api-key",
    )
    return MtnMomoClient(settings)


def make_response(status_code, body=None):
    response = Mock()
    response.status_code = status_code
    response.json.return_value = body or {}

    def raise_for_status():
        if status_code >= 400:
            request = httpx.Request("GET", "https://example.test")
            error_response = httpx.Response(
                status_code, request=request
            )
            raise httpx.HTTPStatusError(
                "HTTP error",
                request=request,
                response=error_response,
            )

    response.raise_for_status.side_effect = raise_for_status
    return response


def test_get_access_token_returns_token(monkeypatch):
    client = make_client()
    post = Mock(return_value=make_response(
        200, {"access_token": "test-token"}
    ))
    monkeypatch.setattr("app.services.mtn_momo_service.httpx.post", post)

    token = client.get_access_token()

    assert token == "test-token"
    assert post.call_args.args[0].endswith("/collection/token/")
    assert post.call_args.kwargs["auth"] == (
        "test-api-user", "test-api-key"
    )
    assert (
        post.call_args.kwargs["headers"]["Ocp-Apim-Subscription-Key"]
        == "test-subscription-key"
    )


def test_request_to_pay_sends_expected_payload(monkeypatch):
    client = make_client()
    reference_id = str(uuid4())
    post = Mock(side_effect=[
        make_response(200, {"access_token": "test-token"}),
        make_response(202),
    ])
    monkeypatch.setattr("app.services.mtn_momo_service.httpx.post", post)

    result = client.request_to_pay(
        reference_id=reference_id,
        external_id="IDENTIFY-TEST-001",
        amount=Decimal("25.00"),
        currency="GHS",
        payer_msisdn="233200000000",
    )

    assert result is None
    request_call = post.call_args_list[1]
    assert request_call.args[0].endswith("/collection/v1_0/requesttopay")
    assert request_call.kwargs["json"] == {
        "amount": "25.00",
        "currency": "GHS",
        "externalId": "IDENTIFY-TEST-001",
        "payer": {
            "partyIdType": "MSISDN",
            "partyId": "233200000000",
        },
        "payerMessage": "IDENTIFY assessment payment",
        "payeeNote": "IDENTIFY assessment payment",
    }
    assert request_call.kwargs["headers"]["X-Reference-Id"] == reference_id
    assert (
        request_call.kwargs["headers"]["Authorization"]
        == "Bearer test-token"
    )


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("reference_id", "not-a-uuid"),
        ("amount", "0"),
        ("amount", "-2"),
        ("amount", "not-a-number"),
        ("currency", "ghs"),
        ("currency", "GH"),
        ("payer_msisdn", "233-20-000-0000"),
    ],
)
def test_request_to_pay_rejects_invalid_inputs(
    monkeypatch, field, value
):
    client = make_client()
    post = Mock()
    monkeypatch.setattr("app.services.mtn_momo_service.httpx.post", post)

    arguments = {
        "reference_id": str(uuid4()),
        "external_id": "IDENTIFY-TEST-002",
        "amount": "25.00",
        "currency": "GHS",
        "payer_msisdn": "233200000000",
    }
    arguments[field] = value

    with pytest.raises(ValueError):
        client.request_to_pay(**arguments)

    post.assert_not_called()


def test_get_payment_status_returns_status(monkeypatch):
    client = make_client()
    reference_id = str(uuid4())
    post = Mock(return_value=make_response(
        200, {"access_token": "test-token"}
    ))
    get = Mock(return_value=make_response(
        200,
        {
            "status": "PENDING",
            "amount": "25.00",
            "currency": "GHS",
        },
    ))
    monkeypatch.setattr("app.services.mtn_momo_service.httpx.post", post)
    monkeypatch.setattr("app.services.mtn_momo_service.httpx.get", get)

    result = client.get_payment_status(reference_id)

    assert result["status"] == "PENDING"
    assert get.call_args.args[0].endswith(
        f"/collection/v1_0/requesttopay/{reference_id}"
    )


def test_verification_accepts_matching_successful_payment(monkeypatch):
    client = make_client()
    monkeypatch.setattr(
        client,
        "get_payment_status",
        lambda reference_id: {
            "status": "SUCCESSFUL",
            "amount": "25.00",
            "currency": "GHS",
        },
    )

    result = client.verify_successful_payment(
        reference_id=str(uuid4()),
        expected_amount="25.00",
        expected_currency="GHS",
    )

    assert result["status"] == "SUCCESSFUL"


@pytest.mark.parametrize(
    ("payment_result", "expected_amount", "expected_currency"),
    [
        (
            {"status": "PENDING", "amount": "25.00", "currency": "GHS"},
            "25.00",
            "GHS",
        ),
        (
            {"status": "SUCCESSFUL", "amount": "10.00", "currency": "GHS"},
            "25.00",
            "GHS",
        ),
        (
            {"status": "SUCCESSFUL", "amount": "25.00", "currency": "EUR"},
            "25.00",
            "GHS",
        ),
    ],
)
def test_verification_rejects_unconfirmed_or_mismatched_payment(
    monkeypatch, payment_result, expected_amount, expected_currency
):
    client = make_client()
    monkeypatch.setattr(
        client,
        "get_payment_status",
        lambda reference_id: payment_result,
    )

    with pytest.raises(MtnMomoError):
        client.verify_successful_payment(
            reference_id=str(uuid4()),
            expected_amount=expected_amount,
            expected_currency=expected_currency,
        )


def test_get_access_token_rejects_non_object_json(monkeypatch):
    client = make_client()
    post = Mock(return_value=make_response(200, ["unexpected", "response"]))
    monkeypatch.setattr("app.services.mtn_momo_service.httpx.post", post)

    with pytest.raises(MtnMomoError, match="invalid token response"):
        client.get_access_token()

def test_missing_subscription_key_is_rejected():
    settings = Settings.model_construct(
        mtn_momo_base_url="https://sandbox.momodeveloper.mtn.com",
        mtn_momo_target_environment="sandbox",
        mtn_momo_collection_subscription_key="",
        mtn_momo_api_user="test-api-user",
        mtn_momo_api_key="test-api-key",
    )
    client = MtnMomoClient(settings)

    with pytest.raises(MtnMomoError, match="subscription key"):
        client.get_access_token()
