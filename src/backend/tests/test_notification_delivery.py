from app.services import notification_service


def test_push_sent_to_a_recipient_with_a_registered_token(client, admin, mentor, student, seed, monkeypatch):
    calls = []
    monkeypatch.setattr(
        notification_service, "_post_expo_push", lambda token, event_type, message: calls.append((token, event_type, message))
    )
    client.patch(
        "/api/v1/users/me",
        json={"expo_push_token": "ExponentPushToken[student-token]"},
        headers=student.headers,
    )
    session = seed.mentor_session(mentor.id, student.id)

    response = client.delete(f"/api/v1/admin/sessions/{session['id']}", headers=admin.headers)

    assert response.status_code == 204
    assert calls == [("ExponentPushToken[student-token]", "session_cancelled", f"Your session {session['id']} was cancelled.")]


def test_push_skipped_without_a_registered_token(client, admin, mentor, student, seed, monkeypatch):
    calls = []
    monkeypatch.setattr(
        notification_service, "_post_expo_push", lambda token, event_type, message: calls.append(token)
    )
    session = seed.mentor_session(mentor.id, student.id)

    client.delete(f"/api/v1/admin/sessions/{session['id']}", headers=admin.headers)

    assert calls == []


def test_push_respects_notification_preferences(client, admin, mentor, student, seed, monkeypatch):
    calls = []
    monkeypatch.setattr(
        notification_service, "_post_expo_push", lambda token, event_type, message: calls.append(token)
    )
    client.patch(
        "/api/v1/users/me",
        json={
            "expo_push_token": "ExponentPushToken[student-token]",
            "notification_preferences": {
                "assessment_results": True,
                "session_reminders": False,
                "program_updates": False,
            },
        },
        headers=student.headers,
    )
    session = seed.mentor_session(mentor.id, student.id)

    client.delete(f"/api/v1/admin/sessions/{session['id']}", headers=admin.headers)

    assert calls == []


def test_push_delivery_failure_does_not_break_the_request(client, admin, mentor, student, seed, db, monkeypatch):
    def _raise(token, event_type, message):
        raise RuntimeError("network is down")

    monkeypatch.setattr(notification_service, "_post_expo_push", _raise)
    client.patch(
        "/api/v1/users/me",
        json={"expo_push_token": "ExponentPushToken[student-token]"},
        headers=student.headers,
    )
    session = seed.mentor_session(mentor.id, student.id)

    response = client.delete(f"/api/v1/admin/sessions/{session['id']}", headers=admin.headers)

    assert response.status_code == 204
    assert any(row["event_type"] == "session_cancelled" for row in db.rows("notifications"))


def test_email_sent_when_smtp_is_configured(client, admin, mentor, student, seed, monkeypatch):
    calls = []
    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
    monkeypatch.setattr(
        notification_service,
        "_send_smtp_email",
        lambda to_email, event_type, message: calls.append((to_email, event_type, message)),
    )
    session = seed.mentor_session(mentor.id, student.id)

    client.delete(f"/api/v1/admin/sessions/{session['id']}", headers=admin.headers)

    assert (student.email, "session_cancelled", f"Your session {session['id']} was cancelled.") in calls
    assert (mentor.email, "session_cancelled", f"Session {session['id']} was cancelled by an administrator.") in calls


def test_email_skipped_when_smtp_is_not_configured(client, admin, mentor, student, seed, monkeypatch):
    calls = []
    monkeypatch.delenv("SMTP_HOST", raising=False)
    monkeypatch.setattr(
        notification_service,
        "_send_smtp_email",
        lambda to_email, event_type, message: calls.append(to_email),
    )
    session = seed.mentor_session(mentor.id, student.id)

    client.delete(f"/api/v1/admin/sessions/{session['id']}", headers=admin.headers)

    assert calls == []


def test_session_reminder_job_notifies_mentor_and_student_once(client, db, admin, mentor, student, seed):
    from datetime import UTC, datetime, timedelta

    soon = (datetime.now(UTC) + timedelta(minutes=30)).isoformat()
    seed.mentor_session(mentor.id, student.id, scheduled_at=soon)

    first = client.post("/api/v1/admin/jobs/session-reminders", headers=admin.headers)
    second = client.post("/api/v1/admin/jobs/session-reminders", headers=admin.headers)

    assert first.status_code == 200
    assert first.json() == {"reminders_sent": 1}
    assert second.json() == {"reminders_sent": 0}  # already reminded — not sent twice
    reminder_rows = [row for row in db.rows("notifications") if row["event_type"] == "session_reminder"]
    assert {row["user_id"] for row in reminder_rows} == {mentor.id, student.id}


def test_session_reminder_job_ignores_sessions_outside_the_window(client, db, admin, mentor, student, seed):
    from datetime import UTC, datetime, timedelta

    far_away = (datetime.now(UTC) + timedelta(hours=5)).isoformat()
    seed.mentor_session(mentor.id, student.id, scheduled_at=far_away)

    response = client.post("/api/v1/admin/jobs/session-reminders", headers=admin.headers)

    assert response.json() == {"reminders_sent": 0}


def test_non_admin_cannot_run_the_session_reminder_job(client, mentor):
    response = client.post("/api/v1/admin/jobs/session-reminders", headers=mentor.headers)

    assert response.status_code == 403
