import pytest


def test_protected_route_without_token_returns_401(client):
    response = client.get("/api/v1/dashboard")
    assert response.status_code == 401


def test_protected_route_with_unknown_token_returns_401(client):
    response = client.get(
        "/api/v1/dashboard", headers={"Authorization": "Bearer not-a-real-token"}
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired token."


def test_user_without_role_metadata_returns_401(client, make_user):
    roleless = make_user(None)
    response = client.get("/api/v1/dashboard", headers=roleless.headers)
    assert response.status_code == 401
    assert response.json()["detail"] == "User has no valid role assigned."


def test_pending_mentor_blocked_on_any_protected_route(client, pending_mentor):
    response = client.get("/api/v1/mentor/sessions", headers=pending_mentor.headers)
    assert response.status_code == 403
    assert response.json()["detail"] == "Your account is pending administrator approval."


def test_unconfirmed_email_blocked_on_any_protected_route(client, make_user):
    # Defect #73, defense-in-depth: even a role that never registered as
    # pending (mentor/admin) — or a token issued/persisted before this check
    # existed — must not reach a protected endpoint with an unconfirmed email.
    unverified = make_user("student", email_confirmed=False)
    response = client.get("/api/v1/dashboard", headers=unverified.headers)
    assert response.status_code == 403
    assert response.json()["detail"] == "Please verify your email before continuing."


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("get", "/api/v1/mentor/sessions"),
        ("get", "/api/v1/admin/users"),
        ("get", "/api/v1/admin/program-modules"),
        ("get", "/api/v1/parent/students"),
    ],
)
def test_student_cannot_reach_other_roles_routes(client, student, method, path):
    response = getattr(client, method)(path, headers=student.headers)
    assert response.status_code == 403
    assert response.json()["detail"] == "Insufficient permissions."


def test_mentor_cannot_reach_admin_routes(client, mentor):
    response = client.get("/api/v1/admin/users", headers=mentor.headers)
    assert response.status_code == 403


def test_parent_cannot_reach_mentor_routes(client, parent):
    response = client.get("/api/v1/mentor/sessions", headers=parent.headers)
    assert response.status_code == 403


def test_role_holder_reaches_own_route(client, mentor):
    response = client.get("/api/v1/mentor/sessions", headers=mentor.headers)
    assert response.status_code == 200


def test_user_metadata_admin_claim_cannot_grant_admin_access(
    client, make_user, fake_supabase_client
):
    ordinary_user = make_user("student")
    record = fake_supabase_client.auth.users_by_id[ordinary_user.id]

    # Simulate a user forging an administrator claim in editable metadata.
    record["user_metadata"]["role"] = "admin"

    response = client.get(
        "/api/v1/admin/users",
        headers=ordinary_user.headers,
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Insufficient permissions."
