def test_get_me_returns_profile(client, student):
    response = client.get("/api/v1/users/me", headers=student.headers)

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == student.id
    assert body["email"] == student.email
    assert body["full_name"] == "Ama Student"


def test_get_me_without_bearer_token_returns_401(client):
    response = client.get("/api/v1/users/me")
    assert response.status_code == 401


def test_update_me_merges_metadata_without_wiping_other_fields(client, student):
    client.patch("/api/v1/users/me", json={"phone": "0551234567"}, headers=student.headers)

    response = client.patch(
        "/api/v1/users/me",
        json={"notification_preferences": {"program_updates": True}},
        headers=student.headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["phone"] == "0551234567"
    assert body["full_name"] == "Ama Student"
    assert body["notification_preferences"] == {
        "assessment_results": True,
        "session_reminders": True,
        "program_updates": True,
    }


def test_change_password_with_wrong_current_password_returns_401(client, student):
    response = client.post(
        "/api/v1/users/me/password",
        json={"current_password": "wrongpass", "new_password": "newlongenough"},
        headers=student.headers,
    )
    assert response.status_code == 401


def test_change_password_success_allows_login_with_new_password(client, student):
    response = client.post(
        "/api/v1/users/me/password",
        json={"current_password": "longenough", "new_password": "newlongenough"},
        headers=student.headers,
    )
    assert response.status_code == 200

    login = client.post(
        "/api/v1/auth/login",
        json={"email": student.email, "password": "newlongenough"},
    )
    assert login.status_code == 200


def test_change_password_too_short_returns_422(client, student):
    response = client.post(
        "/api/v1/users/me/password",
        json={"current_password": "longenough", "new_password": "short"},
        headers=student.headers,
    )
    assert response.status_code == 422


def test_delete_me_removes_account(client, student):
    response = client.delete("/api/v1/users/me", headers=student.headers)
    assert response.status_code == 200

    login = client.post(
        "/api/v1/auth/login",
        json={"email": student.email, "password": "longenough"},
    )
    assert login.status_code == 401


def test_upload_avatar_sets_avatar_url(client, student):
    response = client.post(
        "/api/v1/users/me/avatar",
        headers=student.headers,
        files={"file": ("avatar.png", b"fake-image-bytes", "image/png")},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["avatar_url"].startswith("https://")
    assert "avatars" in body["avatar_url"]


def test_upload_avatar_rejects_non_image_content_type(client, student):
    response = client.post(
        "/api/v1/users/me/avatar",
        headers=student.headers,
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert response.status_code == 400


def test_resend_consent_invites_parent_email(client, student, fake_supabase_client):
    response = client.post(
        "/api/v1/users/me/resend-consent",
        json={"parent_email": "guardian@example.com"},
        headers=student.headers,
    )

    assert response.status_code == 200
    assert fake_supabase_client.auth.invited_emails == ["guardian@example.com"]
