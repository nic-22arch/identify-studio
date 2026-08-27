def _create_session(client, admin, mentor, student, scheduled_at, venue="Room A", duration_minutes=None):
    payload = {
        "mentor_id": mentor.id,
        "student_id": student.id,
        "scheduled_at": scheduled_at,
        "venue": venue,
    }
    if duration_minutes is not None:
        payload["duration_minutes"] = duration_minutes
    return client.post("/api/v1/admin/sessions", json=payload, headers=admin.headers)


def test_admin_schedules_a_session(client, db, admin, mentor, student):
    response = _create_session(client, admin, mentor, student, "2026-08-10T10:00:00+00:00")

    assert response.status_code == 201
    body = response.json()
    assert body["mentor_id"] == mentor.id
    assert body["student_id"] == student.id
    assert body["venue"] == "Room A"
    assert body["status"] == "scheduled"
    assert len(db.rows("mentor_sessions")) == 1


def test_double_booking_the_same_mentor_returns_409(client, db, admin, mentor, student):
    _create_session(client, admin, mentor, student, "2026-08-10T10:00:00+00:00")

    response = _create_session(
        client, admin, mentor, student, "2026-08-10T10:30:00+00:00", venue="Room B"
    )

    assert response.status_code == 409
    assert "already booked" in response.json()["detail"]
    assert len(db.rows("mentor_sessions")) == 1


def test_double_booking_the_same_venue_returns_409(
    client, admin, mentor, student, make_user
):
    other_mentor = make_user("mentor")
    _create_session(client, admin, mentor, student, "2026-08-10T10:00:00+00:00")

    response = _create_session(
        client, admin, other_mentor, student, "2026-08-10T10:30:00+00:00", venue="Room A"
    )

    assert response.status_code == 409


def test_non_overlapping_sessions_are_allowed(client, db, admin, mentor, student):
    _create_session(client, admin, mentor, student, "2026-08-10T10:00:00+00:00")

    response = _create_session(client, admin, mentor, student, "2026-08-10T11:00:00+00:00")

    assert response.status_code == 201
    assert len(db.rows("mentor_sessions")) == 2


def test_session_defaults_to_60_minute_duration(client, admin, mentor, student):
    response = _create_session(client, admin, mentor, student, "2026-08-10T10:00:00+00:00")

    assert response.json()["duration_minutes"] == 60


def test_a_longer_session_blocks_a_booking_that_a_60_minute_one_would_not(
    client, admin, mentor, student
):
    _create_session(
        client, admin, mentor, student, "2026-08-10T10:00:00+00:00", duration_minutes=90
    )

    response = _create_session(client, admin, mentor, student, "2026-08-10T11:01:00+00:00")

    assert response.status_code == 409


def test_a_shorter_session_does_not_block_booking_the_old_fixed_60_minute_window_would_have(
    client, admin, mentor, student
):
    _create_session(
        client, admin, mentor, student, "2026-08-10T10:00:00+00:00", duration_minutes=30
    )

    response = _create_session(client, admin, mentor, student, "2026-08-10T10:30:00+00:00")

    assert response.status_code == 201


def test_cancelled_sessions_do_not_block_rebooking(client, admin, mentor, student, seed):
    seed.mentor_session(
        mentor.id, student.id, scheduled_at="2026-08-10T10:00:00+00:00", status="cancelled"
    )

    response = _create_session(client, admin, mentor, student, "2026-08-10T10:00:00+00:00")

    assert response.status_code == 201


def test_admin_reschedules_a_session(client, db, admin, mentor, student, seed):
    session = seed.mentor_session(mentor.id, student.id, scheduled_at="2026-08-10T10:00:00+00:00")

    response = client.patch(
        f"/api/v1/admin/sessions/{session['id']}",
        json={"scheduled_at": "2026-08-12T14:00:00+00:00", "venue": "Room C"},
        headers=admin.headers,
    )

    assert response.status_code == 200
    updated = db.rows("mentor_sessions")[0]
    assert updated["scheduled_at"] == "2026-08-12T14:00:00+00:00"
    assert updated["venue"] == "Room C"


def test_rescheduling_notifies_mentor_and_student(client, db, admin, mentor, student, seed):
    session = seed.mentor_session(mentor.id, student.id, scheduled_at="2026-08-10T10:00:00+00:00")

    client.patch(
        f"/api/v1/admin/sessions/{session['id']}",
        json={"scheduled_at": "2026-08-12T14:00:00+00:00"},
        headers=admin.headers,
    )

    notified = {row["user_id"]: row for row in db.rows("notifications")}
    assert set(notified) == {mentor.id, student.id}
    assert all(row["event_type"] == "session_rescheduled" for row in notified.values())


def test_rescheduling_into_a_conflict_returns_409(client, admin, mentor, student, seed):
    seed.mentor_session(mentor.id, student.id, scheduled_at="2026-08-10T10:00:00+00:00")
    later = seed.mentor_session(
        mentor.id, student.id, scheduled_at="2026-08-10T15:00:00+00:00", venue="Room B"
    )

    response = client.patch(
        f"/api/v1/admin/sessions/{later['id']}",
        json={"scheduled_at": "2026-08-10T10:30:00+00:00", "venue": "Room A"},
        headers=admin.headers,
    )

    assert response.status_code == 409


def test_rescheduling_a_session_onto_itself_is_allowed(client, admin, mentor, student, seed):
    """The session being edited must not count as its own conflict."""
    session = seed.mentor_session(mentor.id, student.id, scheduled_at="2026-08-10T10:00:00+00:00")

    response = client.patch(
        f"/api/v1/admin/sessions/{session['id']}",
        json={"scheduled_at": "2026-08-10T10:15:00+00:00"},
        headers=admin.headers,
    )

    assert response.status_code == 200


def test_updating_a_session_with_no_fields_returns_400(client, admin, mentor, student, seed):
    session = seed.mentor_session(mentor.id, student.id)

    response = client.patch(
        f"/api/v1/admin/sessions/{session['id']}", json={}, headers=admin.headers
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "No fields to update."


def test_updating_unknown_session_returns_404(client, admin):
    response = client.patch(
        "/api/v1/admin/sessions/does-not-exist",
        json={"venue": "Room Z"},
        headers=admin.headers,
    )

    assert response.status_code == 404


def test_admin_cancels_a_session(client, db, admin, mentor, student, seed):
    session = seed.mentor_session(mentor.id, student.id)

    response = client.delete(f"/api/v1/admin/sessions/{session['id']}", headers=admin.headers)

    assert response.status_code == 204
    assert db.rows("mentor_sessions")[0]["status"] == "cancelled"


def test_cancelling_notifies_mentor_and_student(client, db, admin, mentor, student, seed):
    session = seed.mentor_session(mentor.id, student.id)

    client.delete(f"/api/v1/admin/sessions/{session['id']}", headers=admin.headers)

    notifications = db.rows("notifications")
    assert {row["user_id"] for row in notifications} == {mentor.id, student.id}
    assert all(row["event_type"] == "session_cancelled" for row in notifications)


def test_cancelling_unknown_session_returns_404(client, admin):
    response = client.delete("/api/v1/admin/sessions/does-not-exist", headers=admin.headers)

    assert response.status_code == 404


def test_admin_lists_notes_for_any_session(client, admin, mentor, student, seed):
    session = seed.mentor_session(mentor.id, student.id)
    client.post(
        f"/api/v1/mentor/sessions/{session['id']}/notes",
        json={"note_text": "Great progress today."},
        headers=mentor.headers,
    )

    response = client.get(
        f"/api/v1/admin/sessions/{session['id']}/notes", headers=admin.headers
    )

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["note_text"] == "Great progress today."


def test_admin_listing_notes_for_unknown_session_returns_404(client, admin):
    response = client.get(
        "/api/v1/admin/sessions/does-not-exist/notes", headers=admin.headers
    )

    assert response.status_code == 404


def test_non_admin_cannot_list_session_notes(client, mentor, student, seed):
    session = seed.mentor_session(mentor.id, student.id)

    response = client.get(
        f"/api/v1/admin/sessions/{session['id']}/notes", headers=mentor.headers
    )

    assert response.status_code == 403


def test_mentor_cannot_schedule_sessions(client, mentor, student):
    response = client.post(
        "/api/v1/admin/sessions",
        json={
            "mentor_id": mentor.id,
            "student_id": student.id,
            "scheduled_at": "2026-08-10T10:00:00+00:00",
            "venue": "Room A",
        },
        headers=mentor.headers,
    )

    assert response.status_code == 403


def test_mentor_cannot_cancel_sessions(client, seed, mentor, student):
    session = seed.mentor_session(mentor.id, student.id)

    response = client.delete(f"/api/v1/admin/sessions/{session['id']}", headers=mentor.headers)

    assert response.status_code == 403
