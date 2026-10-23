def _complete_investigator_assessment(client, seed, student) -> str:
    investigator_question = seed.shs_question("I enjoy investigating things", investigator=1.0)
    artist_question = seed.shs_question("I enjoy drawing", artist=1.0)
    seed.db.insert(
        "assessment_attempts",
        {"student_id": student.id, "status": "completed"},
    )
    seed.approved_payment(student.id, "shs")

    attempt_id = client.post("/api/v1/shs-assessment", headers=student.headers).json()["id"]
    client.post(
        f"/api/v1/shs-assessment/{attempt_id}/answers",
        json={
            "answers": [
                {"question_id": investigator_question["id"], "response_value": 5},
                {"question_id": artist_question["id"], "response_value": 1},
            ]
        },
    )
    return attempt_id


def test_get_shs_questions_returns_seeded_questions(client, seed):
    seed.shs_question("I enjoy investigating things", investigator=1.0)

    response = client.get("/api/v1/shs-assessment/questions")

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["track_weights"] == {"investigator": 1.0}


def test_start_shs_assessment_requires_authentication(client):
    assert client.post("/api/v1/shs-assessment").status_code == 401


def test_start_shs_assessment_creates_in_progress_attempt(client, db, seed, student):
    seed.db.insert(
        "assessment_attempts",
        {"student_id": student.id, "status": "completed"},
    )
    seed.approved_payment(student.id, "shs")
    response = client.post("/api/v1/shs-assessment", headers=student.headers)

    assert response.status_code == 201
    body = response.json()
    assert body["student_id"] == student.id
    assert body["status"] == "in_progress"
    assert db.rows("shs_assessment_attempts")[0]["id"] == body["id"]


def test_shs_current_attempt_without_one_returns_404(client, student):
    response = client.get("/api/v1/shs-assessment/current", headers=student.headers)

    assert response.status_code == 404


def test_submit_shs_answers_persists_responses(client, db, seed, student):
    question = seed.shs_question("I enjoy investigating things", investigator=1.0)
    attempt = seed.shs_attempt(student.id)

    response = client.post(
        f"/api/v1/shs-assessment/{attempt['id']}/answers",
        json={"answers": [{"question_id": question["id"], "response_value": 3}]},
    )

    assert response.status_code == 204
    assert db.rows("shs_assessment_answers") == [
        {
            "attempt_id": attempt["id"],
            "question_id": question["id"],
            "response_value": 3.0,
            "selected_option_id": None,
        }
    ]


def test_submit_shs_assessment_scores_and_returns_primary_track(client, seed, student):
    attempt_id = _complete_investigator_assessment(client, seed, student)

    response = client.post(f"/api/v1/shs-assessment/{attempt_id}/submit")

    assert response.status_code == 200
    body = response.json()
    assert body["primary_track"] == "investigator"
    scores = {score["track"]: score["percentage"] for score in body["scores"]}
    assert scores["investigator"] == 100.0
    assert scores["artist"] == 20.0


def test_submit_shs_assessment_marks_attempt_completed(client, db, seed, student):
    attempt_id = _complete_investigator_assessment(client, seed, student)

    client.post(f"/api/v1/shs-assessment/{attempt_id}/submit")

    attempt = next(row for row in db.rows("shs_assessment_attempts") if row["id"] == attempt_id)
    assert attempt["status"] == "completed"
    assert attempt["completed_at"] is not None


def test_submit_shs_assessment_does_not_create_an_enrollment(client, db, seed, student):
    """Unlike the core assessment, an SHS result is informational only (#75)."""
    attempt_id = _complete_investigator_assessment(client, seed, student)

    client.post(f"/api/v1/shs-assessment/{attempt_id}/submit")

    assert db.rows("enrollments") == []


def test_submit_shs_assessment_notifies_student(client, db, seed, student):
    attempt_id = _complete_investigator_assessment(client, seed, student)

    client.post(f"/api/v1/shs-assessment/{attempt_id}/submit")

    notifications = db.rows("notifications")
    assert {row["event_type"] for row in notifications} == {"shs_assessment_scored"}
    assert notifications[0]["user_id"] == student.id


def test_get_shs_result_returns_persisted_scores(client, seed, student):
    attempt_id = _complete_investigator_assessment(client, seed, student)
    client.post(f"/api/v1/shs-assessment/{attempt_id}/submit")

    response = client.get(f"/api/v1/shs-assessment/{attempt_id}/result")

    assert response.status_code == 200
    body = response.json()
    assert body["primary_track"] == "investigator"


def test_get_shs_latest_result_with_no_completed_attempt_returns_null(client, student):
    response = client.get("/api/v1/shs-assessment/latest-result", headers=student.headers)

    assert response.status_code == 200
    assert response.json() is None


def test_get_shs_latest_result_returns_most_recent_completed_attempt(client, seed, student):
    attempt_id = _complete_investigator_assessment(client, seed, student)
    client.post(f"/api/v1/shs-assessment/{attempt_id}/submit")

    response = client.get("/api/v1/shs-assessment/latest-result", headers=student.headers)

    assert response.status_code == 200
    assert response.json()["primary_track"] == "investigator"


def test_admin_creates_an_shs_question(client, admin):
    response = client.post(
        "/api/v1/admin/shs-questions",
        headers=admin.headers,
        json={"text": "I enjoy investigating things", "track_weights": {"investigator": 1.0}},
    )

    assert response.status_code == 201
    assert response.json()["text"] == "I enjoy investigating things"


def test_non_admin_cannot_create_shs_questions(client, student):
    response = client.post(
        "/api/v1/admin/shs-questions",
        headers=student.headers,
        json={"text": "I enjoy investigating things", "track_weights": {"investigator": 1.0}},
    )

    assert response.status_code == 403
