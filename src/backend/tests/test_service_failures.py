from types import SimpleNamespace


def _raise(*args, **kwargs):
    raise Exception("supabase unavailable")


def test_register_when_auth_provider_is_down_returns_503(
    client, fake_supabase_client, monkeypatch
):
    monkeypatch.setattr(fake_supabase_client.auth, "sign_up", _raise)

    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "outage@example.com",
            "password": "longenough",
            "full_name": "Outage",
            "role": "parent",
        },
    )

    assert response.status_code == 503


def test_logout_when_auth_provider_is_down_returns_503(
    client, fake_supabase_client, monkeypatch
):
    monkeypatch.setattr(fake_supabase_client.auth.admin, "sign_out", _raise)

    response = client.post(
        "/api/v1/auth/logout", headers={"Authorization": "Bearer some-token"}
    )

    assert response.status_code == 503


def test_token_check_returning_no_user_returns_401(client, fake_supabase_client, monkeypatch):
    monkeypatch.setattr(
        fake_supabase_client.auth, "get_user", lambda token: SimpleNamespace(user=None)
    )

    response = client.get("/api/v1/dashboard", headers={"Authorization": "Bearer token"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired token."


def test_listing_users_when_auth_provider_is_down_returns_503(
    client, fake_supabase_client, admin, monkeypatch
):
    monkeypatch.setattr(fake_supabase_client.auth.admin, "list_users", _raise)

    response = client.get("/api/v1/admin/users", headers=admin.headers)

    assert response.status_code == 503


def test_updating_a_user_that_fails_to_save_returns_400(
    client, fake_supabase_client, admin, student, monkeypatch
):
    monkeypatch.setattr(fake_supabase_client.auth.admin, "update_user_by_id", _raise)

    response = client.patch(
        f"/api/v1/admin/users/{student.id}",
        json={"full_name": "Never Saved"},
        headers=admin.headers,
    )

    assert response.status_code == 400


def test_starting_an_attempt_that_does_not_persist_returns_503(
    client, db, seed, student, monkeypatch
):
    seed.approved_payment(student.id, "core")
    monkeypatch.setattr(db, "insert", lambda table, payload: [])

    response = client.post("/api/v1/assessments", headers=student.headers)

    assert response.status_code == 503
    assert response.json()["detail"] == "Could not start the paid assessment."


def test_parent_link_that_does_not_persist_returns_503(
    client, db, admin, parent, student, monkeypatch
):
    monkeypatch.setattr(db, "insert", lambda table, payload: [])

    response = client.post(
        "/api/v1/admin/parent-links",
        json={"parent_id": parent.id, "student_id": student.id},
        headers=admin.headers,
    )

    assert response.status_code == 503
    assert response.json()["detail"] == "Could not create parent link."
