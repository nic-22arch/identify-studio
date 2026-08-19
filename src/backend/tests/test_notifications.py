from app.services import notification_service


def test_notifications_require_authentication(client):
    assert client.get("/api/v1/notifications").status_code == 401


def test_user_with_no_notifications_gets_empty_list(client, student):
    response = client.get("/api/v1/notifications", headers=student.headers)

    assert response.status_code == 200
    assert response.json() == []


def test_user_sees_their_notifications_newest_first(client, seed, student):
    seed.notification(student.id, event_type="enrollment_created", message="Enrolled")
    seed.notification(student.id, event_type="assessment_scored", message="Scored")

    response = client.get("/api/v1/notifications", headers=student.headers)

    assert response.status_code == 200
    body = response.json()
    assert [row["event_type"] for row in body] == ["assessment_scored", "enrollment_created"]
    assert body[0]["message"] == "Scored"
    assert body[0]["read_at"] is None


def test_user_does_not_see_another_users_notifications(client, seed, student, make_user):
    other_student = make_user("student")
    seed.notification(other_student.id, message="Not yours")

    response = client.get("/api/v1/notifications", headers=student.headers)

    assert response.json() == []


def test_notify_writes_an_in_app_row(fake_supabase_client, db):
    notification_service.notify(
        fake_supabase_client, "user-1", "session_reminder", "Session tomorrow at 10:00"
    )

    (row,) = db.rows("notifications")
    assert row["user_id"] == "user-1"
    assert row["event_type"] == "session_reminder"
    assert row["message"] == "Session tomorrow at 10:00"
    assert row["read_at"] is None
    assert row["created_at"]


def test_notify_delivery_degrades_gracefully_without_a_real_admin_client(fake_supabase_client, db):
    """Called directly (not through the `client`/TestClient fixture, so
    `app.dependencies.get_supabase_admin_client` isn't patched to the fake): push/email
    delivery can't look up the recipient's contact info and must silently no-op rather
    than raise, since the in-app write above is the part every UI actually reads."""
    notification_service.notify(fake_supabase_client, "user-1", "session_reminder", "Reminder")

    assert len(db.rows("notifications")) == 1
