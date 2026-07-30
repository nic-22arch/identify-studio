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


def test_notify_delivery_placeholders_are_no_ops(fake_supabase_client, db):
    """Push/email are unimplemented pending provider selection (ADR-012)."""
    notification_service.notify(fake_supabase_client, "user-1", "session_reminder", "Reminder")

    assert notification_service._send_push_placeholder("user-1", "e", "m") is None
    assert notification_service._send_email_placeholder("user-1", "e", "m") is None
    assert len(db.rows("notifications")) == 1
