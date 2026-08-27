def _confirm_email(fake_supabase_client, email: str) -> str:
    """Simulate the user clicking Supabase's confirmation link. Returns the user id."""
    user_id = next(
        record["id"]
        for record in fake_supabase_client.auth.users_by_id.values()
        if record["email"] == email
    )
    fake_supabase_client.auth.confirm_email(user_id)
    return user_id


def test_register_with_short_password_returns_422(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"email": "a@example.com", "password": "short", "full_name": "A", "role": "student"},
    )
    assert response.status_code == 422


def test_register_with_mentor_role_is_pending_and_gets_no_token(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "m@example.com",
            "password": "longenough",
            "full_name": "M",
            "role": "mentor",
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["access_token"] == ""
    assert body["user"]["role"] == "mentor"
    assert body["user"]["approved"] is False


def test_register_with_admin_role_is_pending_and_gets_no_token(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "adm@example.com",
            "password": "longenough",
            "full_name": "Admin",
            "role": "admin",
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["access_token"] == ""
    assert body["user"]["role"] == "admin"
    assert body["user"]["approved"] is False


def test_register_with_disposable_email_returns_422(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "attacker@mailinator.com",
            "password": "longenough",
            "full_name": "Attacker",
            "role": "parent",
        },
    )
    assert response.status_code == 422


def test_register_student_with_disposable_parent_email_returns_422(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "kid@example.com",
            "password": "longenough",
            "full_name": "Kid",
            "role": "student",
            "parental_consent": True,
            "parent_email": "fake@guerrillamail.com",
        },
    )
    assert response.status_code == 422


def test_register_with_disposable_email_is_case_insensitive(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "attacker@MAILINATOR.COM",
            "password": "longenough",
            "full_name": "Attacker",
            "role": "parent",
        },
    )
    assert response.status_code == 422


def test_register_student_without_parental_consent_returns_422(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "kid@example.com",
            "password": "longenough",
            "full_name": "Kid",
            "role": "student",
        },
    )
    assert response.status_code == 422


def test_register_success_returns_201_but_no_token_until_email_confirmed(client):
    # Defect #73 — a fresh registration must not hand back a usable token
    # before the caller has proven they own the email address.
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "new@example.com",
            "password": "longenough",
            "full_name": "New User",
            "role": "student",
            "parental_consent": True,
            "parent_email": "guardian@example.com",
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["access_token"] == ""
    assert body["user"]["email"] == "new@example.com"
    assert body["user"]["full_name"] == "New User"
    assert body["user"]["role"] == "student"
    assert body["user"]["parental_consent"] is True
    assert body["user"]["parent_email"] == "guardian@example.com"


def test_register_duplicate_email_returns_400(client):
    payload = {
        "email": "dup@example.com",
        "password": "longenough",
        "full_name": "Dup",
        "role": "parent",
    }
    client.post("/api/v1/auth/register", json=payload)
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 400


def test_login_success_returns_200(client, fake_supabase_client):
    payload = {
        "email": "login@example.com",
        "password": "longenough",
        "full_name": "Login User",
        "role": "parent",
    }
    client.post("/api/v1/auth/register", json=payload)
    _confirm_email(fake_supabase_client, payload["email"])

    response = client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
    )
    assert response.status_code == 200
    assert response.json()["access_token"] == "token-login@example.com"


def test_login_with_unconfirmed_email_returns_403(client):
    # Defect #73 — the core fix: registering does not by itself grant access.
    payload = {
        "email": "unverified@example.com",
        "password": "longenough",
        "full_name": "Unverified User",
        "role": "parent",
    }
    client.post("/api/v1/auth/register", json=payload)

    response = client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
    )
    assert response.status_code == 403
    assert response.json()["detail"] == (
        "Please verify your email before logging in. Check your inbox for the confirmation link."
    )


def test_login_with_pending_mentor_returns_403(client, fake_supabase_client):
    payload = {
        "email": "pending-mentor@example.com",
        "password": "longenough",
        "full_name": "Pending Mentor",
        "role": "mentor",
    }
    client.post("/api/v1/auth/register", json=payload)
    # Confirmed email but still admin-unapproved — isolates the approval gate
    # from the (separately tested) email-confirmation gate above it.
    _confirm_email(fake_supabase_client, payload["email"])

    response = client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
    )
    assert response.status_code == 403
    assert response.json()["detail"] == "Your account is pending administrator approval."


def test_login_with_approved_mentor_returns_200(client, fake_supabase_client):
    payload = {
        "email": "approved-mentor@example.com",
        "password": "longenough",
        "full_name": "Approved Mentor",
        "role": "mentor",
    }
    client.post("/api/v1/auth/register", json=payload)
    user_id = _confirm_email(fake_supabase_client, payload["email"])
    fake_supabase_client.auth.users_by_id[user_id]["user_metadata"]["approved"] = True

    response = client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
    )
    assert response.status_code == 200
    assert response.json()["access_token"] == f"token-{payload['email']}"


def test_login_invalid_credentials_returns_401(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "nouser@example.com", "password": "wrongpass"},
    )
    assert response.status_code == 401


def test_logout_without_bearer_token_returns_401(client):
    response = client.post("/api/v1/auth/logout")
    assert response.status_code == 401


def test_logout_with_bearer_token_returns_200(client, fake_supabase_client):
    response = client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": "Bearer fake-access-token"},
    )
    assert response.status_code == 200
    assert fake_supabase_client.auth.signed_out_tokens == ["fake-access-token"]
