"""Email-confirmation and registration-failure behaviour of the auth endpoints."""

from app.config import Settings, get_settings
from app.main import app

STUDENT_BODY = {
    "email": "new@example.com",
    "password": "longenough",
    "full_name": "New User",
    "role": "student",
    "parental_consent": True,
    "parent_email": "guardian@example.com",
}


def _spy_on_sign_up(fake_supabase_client, monkeypatch) -> dict:
    captured: dict = {}
    original = fake_supabase_client.auth.sign_up

    def spy(credentials):
        captured.update(credentials)
        return original(credentials)

    monkeypatch.setattr(fake_supabase_client.auth, "sign_up", spy)
    return captured


def test_register_sends_configured_confirmation_redirect_to_supabase(
    client, fake_supabase_client, monkeypatch
):
    url = "https://app.example.com/auth/confirmed"
    monkeypatch.setitem(
        app.dependency_overrides,
        get_settings,
        lambda: Settings(email_confirmation_redirect_url=url),
    )
    captured = _spy_on_sign_up(fake_supabase_client, monkeypatch)

    response = client.post("/api/v1/auth/register", json=STUDENT_BODY)

    assert response.status_code == 201
    assert captured["options"]["email_redirect_to"] == url
    assert captured["options"]["data"]["full_name"] == "New User"


def test_register_omits_redirect_when_not_configured(client, fake_supabase_client, monkeypatch):
    monkeypatch.setitem(
        app.dependency_overrides,
        get_settings,
        lambda: Settings(email_confirmation_redirect_url=""),
    )
    captured = _spy_on_sign_up(fake_supabase_client, monkeypatch)

    response = client.post("/api/v1/auth/register", json=STUDENT_BODY)

    assert response.status_code == 201
    assert "email_redirect_to" not in captured["options"]


def test_register_supabase_failure_returns_generic_503_without_exception_text(
    client, fake_supabase_client, monkeypatch
):
    def boom(credentials):
        raise OSError(16, "Device or resource busy")

    monkeypatch.setattr(fake_supabase_client.auth, "sign_up", boom)

    response = client.post("/api/v1/auth/register", json=STUDENT_BODY)

    assert response.status_code == 503
    detail = response.json()["detail"].lower()
    assert "errno" not in detail
    assert "busy" not in detail
    assert "temporarily unavailable" in detail


def test_login_when_supabase_reports_email_not_confirmed_returns_403(
    client, fake_supabase_client, monkeypatch
):
    # Real Supabase rejects sign-in for unconfirmed accounts with an error rather
    # than returning the user, so this must not be reported as a bad password.
    class AuthApiError(Exception):
        code = "email_not_confirmed"

    def reject(credentials):
        raise AuthApiError("Email not confirmed")

    monkeypatch.setattr(fake_supabase_client.auth, "sign_in_with_password", reject)

    response = client.post(
        "/api/v1/auth/login",
        json={"email": "new@example.com", "password": "longenough"},
    )

    assert response.status_code == 403
    assert "verify your email" in response.json()["detail"].lower()


def test_login_with_other_supabase_error_is_still_401(client, fake_supabase_client, monkeypatch):
    def reject(credentials):
        raise Exception("Invalid login credentials")

    monkeypatch.setattr(fake_supabase_client.auth, "sign_in_with_password", reject)

    response = client.post(
        "/api/v1/auth/login",
        json={"email": "new@example.com", "password": "wrongpassword"},
    )

    assert response.status_code == 401
