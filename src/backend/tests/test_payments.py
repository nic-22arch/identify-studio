from decimal import Decimal
from types import SimpleNamespace


def configure_core_price(client, admin, price="25.00"):
    return client.put(
        "/api/v1/payments/admin/prices/core",
        headers=admin.headers,
        json={"price_g": price},
    )


def submit_core_payment(client, student, reference="MOMO-REF-1001"):
    return client.post(
        "/api/v1/payments",
        headers=student.headers,
        json={
            "assessment_type": "core",
            "transaction_reference": reference,
        },
    )


def test_student_payment_stays_pending_until_reviewed(client, admin, student):
    price_response = configure_core_price(client, admin)
    assert price_response.status_code == 200

    response = submit_core_payment(client, student)

    assert response.status_code == 201
    assert response.json()["status"] == "pending"
    assert Decimal(str(response.json()["amount_g"])) == Decimal("25.00")
    assert response.json()["payment_method"] == "mtn_momo"


def test_student_cannot_submit_payment_without_configured_price(client, student):
    response = submit_core_payment(client, student)

    assert response.status_code == 409
    assert "price" in response.json()["detail"].lower()


def test_admin_can_approve_payment_once(client, admin, student):
    assert configure_core_price(client, admin).status_code == 200

    payment_response = submit_core_payment(client, student)
    assert payment_response.status_code == 201
    payment_id = payment_response.json()["id"]

    review_response = client.post(
        f"/api/v1/payments/admin/{payment_id}/review",
        headers=admin.headers,
        json={"status": "approved", "admin_note": "Verified against merchant records"},
    )

    assert review_response.status_code == 200
    assert review_response.json()["status"] == "approved"

    second_review = client.post(
        f"/api/v1/payments/admin/{payment_id}/review",
        headers=admin.headers,
        json={"status": "rejected", "admin_note": "Second review"},
    )

    assert second_review.status_code == 409


def test_student_cannot_review_payment(client, admin, student):
    assert configure_core_price(client, admin).status_code == 200

    payment_response = submit_core_payment(client, student)
    assert payment_response.status_code == 201
    payment_id = payment_response.json()["id"]

    response = client.post(
        f"/api/v1/payments/admin/{payment_id}/review",
        headers=student.headers,
        json={"status": "approved"},
    )

    assert response.status_code == 403


def test_mentor_cannot_submit_student_payment(client, admin, mentor):
    assert configure_core_price(client, admin).status_code == 200

    response = submit_core_payment(client, mentor)

    assert response.status_code == 403


def configure_momo_test_client(monkeypatch, provider_status=None):
    from app.services import payment_service

    class FakeMtnMomoClient:
        last_request = None

        def __init__(self, settings):
            self.settings = settings

        def request_to_pay(self, **kwargs):
            FakeMtnMomoClient.last_request = kwargs
            return None

        def get_payment_status(self, reference_id):
            return provider_status or {
                "status": "PENDING",
                "amount": "25.00",
                "currency": "GHS",
            }

    monkeypatch.setattr(
        payment_service,
        "get_settings",
        lambda: SimpleNamespace(mtn_momo_currency="GHS"),
    )
    monkeypatch.setattr(
        payment_service, "MtnMomoClient", FakeMtnMomoClient
    )
    return FakeMtnMomoClient


def start_momo_payment(client, student):
    return client.post(
        "/api/v1/payments/momo/initiate",
        headers=student.headers,
        json={
            "assessment_type": "core",
            "payer_msisdn": "233200000000",
        },
    )


def test_momo_initiation_creates_pending_payment(client, student, admin, monkeypatch):
    fake = configure_momo_test_client(monkeypatch)
    assert configure_core_price(client, admin).status_code == 200

    response = start_momo_payment(client, student)

    assert response.status_code == 201, response.text
    data = response.json()
    assert data["status"] == "pending"
    assert data["payment_origin"] == "mtn_api"
    assert data["currency"] == "GHS"
    assert data["provider_reference"]
    assert fake.last_request["currency"] == "GHS"
    assert fake.last_request["payer_msisdn"] == "233200000000"


def test_momo_unexpected_provider_error_keeps_payment_pending(
    client, student, admin, monkeypatch
):
    fake = configure_momo_test_client(monkeypatch)

    def fail_request(self, **kwargs):
        raise RuntimeError("private provider details")

    monkeypatch.setattr(fake, "request_to_pay", fail_request)
    assert configure_core_price(client, admin).status_code == 200

    response = start_momo_payment(client, student)

    assert response.status_code == 502
    assert "private provider details" not in response.text
    assert "pending" in response.json()["detail"].lower()

    payments = client.get(
        "/api/v1/payments/mine",
        headers=student.headers,
    )
    assert payments.status_code == 200, payments.text
    assert len(payments.json()) == 1
    assert payments.json()[0]["status"] == "pending"


def test_momo_status_pending_does_not_approve(client, student, admin, monkeypatch):
    configure_momo_test_client(monkeypatch, {
        "status": "PENDING",
        "amount": "25.00",
        "currency": "GHS",
    })
    assert configure_core_price(client, admin).status_code == 200
    initiated = start_momo_payment(client, student)
    assert initiated.status_code == 201, initiated.text

    response = client.get(
        f"/api/v1/payments/momo/{initiated.json()['id']}/status",
        headers=student.headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "pending"


def test_momo_status_approves_matching_success(client, student, admin, monkeypatch):
    configure_momo_test_client(monkeypatch, {
        "status": "SUCCESSFUL",
        "amount": "25.00",
        "currency": "GHS",
    })
    assert configure_core_price(client, admin).status_code == 200
    initiated = start_momo_payment(client, student)
    assert initiated.status_code == 201, initiated.text

    response = client.get(
        f"/api/v1/payments/momo/{initiated.json()['id']}/status",
        headers=student.headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "approved"


def test_momo_status_keeps_amount_mismatch_pending_for_review(client, student, admin, monkeypatch):
    configure_momo_test_client(monkeypatch, {
        "status": "SUCCESSFUL",
        "amount": "10.00",
        "currency": "GHS",
    })
    assert configure_core_price(client, admin).status_code == 200
    initiated = start_momo_payment(client, student)
    assert initiated.status_code == 201, initiated.text

    response = client.get(
        f"/api/v1/payments/momo/{initiated.json()['id']}/status",
        headers=student.headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "pending"
    assert "manual reconciliation" in response.json()["admin_note"]


def test_admin_cannot_manually_approve_momo_api_payment(
    client, student, admin, monkeypatch
):
    configure_momo_test_client(monkeypatch)
    assert configure_core_price(client, admin).status_code == 200
    initiated = start_momo_payment(client, student)
    assert initiated.status_code == 201, initiated.text

    response = client.post(
        f"/api/v1/payments/admin/{initiated.json()['id']}/review",
        headers=admin.headers,
        json={"status": "approved", "admin_note": "Manual test"},
    )

    assert response.status_code == 409, response.text
