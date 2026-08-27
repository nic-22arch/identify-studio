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


def test_user_marks_their_own_notification_read(client, seed, student):
    notification = seed.notification(student.id, message="Ready")

    response = client.patch(
        f"/api/v1/notifications/{notification['id']}/read", headers=student.headers
    )

    assert response.status_code == 200
    assert response.json()["read_at"] is not None


def test_user_cannot_mark_another_users_notification_read(client, seed, student, make_user):
    other_student = make_user("student")
    notification = seed.notification(other_student.id, message="Not yours")

    response = client.patch(
        f"/api/v1/notifications/{notification['id']}/read", headers=student.headers
    )

    assert response.status_code == 404


def test_marking_unknown_notification_read_returns_404(client, student):
    response = client.patch(
        "/api/v1/notifications/does-not-exist/read", headers=student.headers
    )

    assert response.status_code == 404


def test_user_marks_all_their_notifications_read(client, seed, student, make_user):
    seed.notification(student.id, message="One")
    seed.notification(student.id, message="Two")
    other_student = make_user("student")
    seed.notification(other_student.id, message="Not yours")

    response = client.post("/api/v1/notifications/read-all", headers=student.headers)

    assert response.status_code == 200
    assert response.json()["marked"] == 2

    unread = client.get("/api/v1/notifications", headers=student.headers).json()
    assert all(row["read_at"] is not None for row in unread)
    other_unread = client.get("/api/v1/notifications", headers=other_student.headers).json()
    assert other_unread[0]["read_at"] is None


def test_admin_broadcasts_to_a_specific_user(client, db, admin, student):
    response = client.post(
        "/api/v1/admin/notifications/broadcast",
        json={"message": "Reminder to complete your profile.", "user_id": student.id},
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.json()["recipients_notified"] == 1
    (row,) = db.rows("notifications")
    assert row["user_id"] == student.id
    assert row["event_type"] == "admin_broadcast"


def test_admin_broadcasts_to_a_role(client, db, admin, make_user):
    make_user("mentor")
    make_user("mentor")
    make_user("student")

    response = client.post(
        "/api/v1/admin/notifications/broadcast",
        json={"message": "New feature for mentors.", "role": "mentor"},
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.json()["recipients_notified"] == 2
    assert len(db.rows("notifications")) == 2


def test_admin_broadcasts_to_everyone(client, db, admin, student, parent, mentor):
    response = client.post(
        "/api/v1/admin/notifications/broadcast",
        json={"message": "Platform maintenance tonight."},
        headers=admin.headers,
    )

    assert response.status_code == 200
    notified_ids = {row["user_id"] for row in db.rows("notifications")}
    assert {student.id, parent.id, mentor.id, admin.id} <= notified_ids


def test_broadcast_rejects_both_user_id_and_role(client, admin, student):
    response = client.post(
        "/api/v1/admin/notifications/broadcast",
        json={"message": "Ambiguous", "user_id": student.id, "role": "mentor"},
        headers=admin.headers,
    )

    assert response.status_code == 422


def test_non_admin_cannot_broadcast(client, mentor, student):
    response = client.post(
        "/api/v1/admin/notifications/broadcast",
        json={"message": "Not allowed", "user_id": student.id},
        headers=mentor.headers,
    )

    assert response.status_code == 403
