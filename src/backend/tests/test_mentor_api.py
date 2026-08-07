def test_mentor_sees_only_their_own_sessions(client, seed, mentor, student, make_user):
    other_mentor = make_user("mentor")
    mine = seed.mentor_session(mentor.id, student.id, scheduled_at="2026-08-10T10:00:00+00:00")
    seed.mentor_session(other_mentor.id, student.id, scheduled_at="2026-08-11T10:00:00+00:00")

    response = client.get("/api/v1/mentor/sessions", headers=mentor.headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["id"] == mine["id"]
    assert body[0]["student_id"] == student.id
    assert body[0]["venue"] == "Room A"
    assert body[0]["status"] == "scheduled"


def test_mentor_schedule_requires_authentication(client):
    assert client.get("/api/v1/mentor/sessions").status_code == 401


def test_mentor_completes_own_session(client, db, seed, mentor, student):
    session = seed.mentor_session(mentor.id, student.id)

    response = client.post(
        f"/api/v1/mentor/sessions/{session['id']}/complete", headers=mentor.headers
    )

    assert response.status_code == 200
    assert response.json()["status"] == "completed"
    assert db.rows("mentor_sessions")[0]["status"] == "completed"


def test_mentor_cannot_complete_another_mentors_session(
    client, seed, mentor, student, make_user
):
    other_mentor = make_user("mentor")
    session = seed.mentor_session(other_mentor.id, student.id)

    response = client.post(
        f"/api/v1/mentor/sessions/{session['id']}/complete", headers=mentor.headers
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Not your session."


def test_completing_unknown_session_returns_404(client, mentor):
    response = client.post(
        "/api/v1/mentor/sessions/does-not-exist/complete", headers=mentor.headers
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Session not found."


def test_mentor_records_a_session_note(client, db, seed, mentor, student):
    session = seed.mentor_session(mentor.id, student.id)

    response = client.post(
        f"/api/v1/mentor/sessions/{session['id']}/notes",
        json={"note_text": "Strong improvement in stage confidence."},
        headers=mentor.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["note_text"] == "Strong improvement in stage confidence."
    assert body["session_id"] == session["id"]
    assert body["mentor_id"] == mentor.id
    assert len(db.rows("session_notes")) == 1


def test_mentor_cannot_note_another_mentors_session(client, seed, mentor, student, make_user):
    other_mentor = make_user("mentor")
    session = seed.mentor_session(other_mentor.id, student.id)

    response = client.post(
        f"/api/v1/mentor/sessions/{session['id']}/notes",
        json={"note_text": "Not my learner."},
        headers=mentor.headers,
    )

    assert response.status_code == 403


def test_noting_unknown_session_returns_404(client, mentor):
    response = client.post(
        "/api/v1/mentor/sessions/does-not-exist/notes",
        json={"note_text": "No session."},
        headers=mentor.headers,
    )

    assert response.status_code == 404


def test_student_cannot_record_notes(client, seed, mentor, student):
    session = seed.mentor_session(mentor.id, student.id)

    response = client.post(
        f"/api/v1/mentor/sessions/{session['id']}/notes",
        json={"note_text": "Self-assessment."},
        headers=student.headers,
    )

    assert response.status_code == 403
