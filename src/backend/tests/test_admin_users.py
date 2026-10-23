def test_admin_lists_all_users(client, admin, student, parent):
    response = client.get("/api/v1/admin/users", headers=admin.headers)

    assert response.status_code == 200
    emails = {user["email"] for user in response.json()}
    assert {admin.email, student.email, parent.email} <= emails


def test_admin_lists_users_filtered_by_role(client, admin, student, parent, mentor):
    response = client.get("/api/v1/admin/users?role=mentor", headers=admin.headers)

    assert response.status_code == 200
    body = response.json()
    assert [user["email"] for user in body] == [mentor.email]
    assert body[0]["role"] == "mentor"
    assert body[0]["full_name"] == "Esi Mentor"


def test_admin_creates_a_mentor_account(client, fake_supabase_client, admin):
    response = client.post(
        "/api/v1/admin/users",
        json={
            "email": "new.mentor@example.com",
            "password": "longenough",
            "full_name": "New Mentor",
            "role": "mentor",
        },
        headers=admin.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "new.mentor@example.com"
    assert body["role"] == "mentor"
    assert body["approved"] is True
    assert "new.mentor@example.com" in fake_supabase_client.auth.users_by_email
    record = fake_supabase_client.auth.users_by_email["new.mentor@example.com"]
    assert record["user_metadata"]["full_name"] == "New Mentor"
    assert record["app_metadata"]["role"] == "mentor"
    assert record["app_metadata"]["approved"] is True


def test_admin_lists_only_pending_users(client, admin, mentor, pending_mentor):
    response = client.get("/api/v1/admin/users?pending=true", headers=admin.headers)

    assert response.status_code == 200
    emails = {user["email"] for user in response.json()}
    assert pending_mentor.email in emails
    assert mentor.email not in emails


def test_admin_creating_a_duplicate_email_returns_400(client, admin, student):
    response = client.post(
        "/api/v1/admin/users",
        json={
            "email": student.email,
            "password": "longenough",
            "full_name": "Duplicate",
            "role": "student",
        },
        headers=admin.headers,
    )

    assert response.status_code == 400


def test_admin_creating_a_user_with_invalid_role_returns_422(client, admin):
    response = client.post(
        "/api/v1/admin/users",
        json={
            "email": "bad.role@example.com",
            "password": "longenough",
            "full_name": "Bad Role",
            "role": "superuser",
        },
        headers=admin.headers,
    )

    assert response.status_code == 422


def test_admin_updates_a_users_name_and_role(client, fake_supabase_client, admin, student):
    response = client.patch(
        f"/api/v1/admin/users/{student.id}",
        json={"full_name": "Renamed Student", "role": "mentor"},
        headers=admin.headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["full_name"] == "Renamed Student"
    assert body["role"] == "mentor"
    record = fake_supabase_client.auth.users_by_id[student.id]
    assert record["user_metadata"]["full_name"] == "Renamed Student"
    assert record["app_metadata"]["role"] == "mentor"


def test_admin_partial_update_leaves_other_fields_intact(client, admin, student):
    response = client.patch(
        f"/api/v1/admin/users/{student.id}",
        json={"full_name": "Only Name Changed"},
        headers=admin.headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["full_name"] == "Only Name Changed"
    assert body["role"] == "student"


def test_admin_updating_unknown_user_returns_404(client, admin):
    response = client.patch(
        "/api/v1/admin/users/does-not-exist",
        json={"full_name": "Ghost"},
        headers=admin.headers,
    )

    assert response.status_code == 404


def test_admin_approves_a_pending_mentor(client, fake_supabase_client, admin, pending_mentor):
    response = client.post(
        f"/api/v1/admin/users/{pending_mentor.id}/approve", headers=admin.headers
    )

    assert response.status_code == 200
    body = response.json()
    assert body["approved"] is True
    record = fake_supabase_client.auth.users_by_id[pending_mentor.id]
    assert record["app_metadata"]["approved"] is True


def test_admin_approving_unknown_user_returns_404(client, admin):
    response = client.post(
        "/api/v1/admin/users/does-not-exist/approve", headers=admin.headers
    )

    assert response.status_code == 404


def test_non_admin_cannot_approve_users(client, parent, pending_mentor):
    response = client.post(
        f"/api/v1/admin/users/{pending_mentor.id}/approve", headers=parent.headers
    )

    assert response.status_code == 403


def test_admin_deactivates_a_user(client, fake_supabase_client, admin, student):
    response = client.post(
        f"/api/v1/admin/users/{student.id}/deactivate", headers=admin.headers
    )

    assert response.status_code == 204
    assert fake_supabase_client.auth.users_by_id[student.id]["ban_duration"] == "876000h"


def test_admin_deactivating_unknown_user_returns_404(client, admin):
    response = client.post(
        "/api/v1/admin/users/does-not-exist/deactivate", headers=admin.headers
    )

    assert response.status_code == 404


def test_admin_reactivates_a_deactivated_user(client, fake_supabase_client, admin, student):
    client.post(f"/api/v1/admin/users/{student.id}/deactivate", headers=admin.headers)

    response = client.post(
        f"/api/v1/admin/users/{student.id}/reactivate", headers=admin.headers
    )

    assert response.status_code == 204
    assert fake_supabase_client.auth.users_by_id[student.id]["ban_duration"] == "0s"


def test_admin_reactivating_unknown_user_returns_404(client, admin):
    response = client.post(
        "/api/v1/admin/users/does-not-exist/reactivate", headers=admin.headers
    )

    assert response.status_code == 404


def test_non_admin_cannot_reactivate_users(client, parent, student):
    response = client.post(
        f"/api/v1/admin/users/{student.id}/reactivate", headers=parent.headers
    )

    assert response.status_code == 403


def test_non_admin_cannot_create_users(client, mentor):
    response = client.post(
        "/api/v1/admin/users",
        json={
            "email": "sneaky@example.com",
            "password": "longenough",
            "full_name": "Sneaky",
            "role": "admin",
        },
        headers=mentor.headers,
    )

    assert response.status_code == 403


def test_non_admin_cannot_deactivate_users(client, parent, student):
    response = client.post(
        f"/api/v1/admin/users/{student.id}/deactivate", headers=parent.headers
    )

    assert response.status_code == 403
