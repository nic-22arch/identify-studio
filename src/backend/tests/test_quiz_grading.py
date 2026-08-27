def _lesson(seed):
    module = seed.program_module("Rhythm Basics")
    return seed.lesson(module["id"], title="Lesson 1")


def test_admin_creates_a_quiz(client, db, admin, seed):
    lesson = _lesson(seed)

    response = client.post(
        "/api/v1/admin/quizzes",
        json={
            "lesson_id": lesson["id"],
            "title": "Rhythm Quiz",
            "questions": [{"id": "q1", "prompt": "Clap the beat", "question_type": "short_answer"}],
            "max_attempts": 2,
        },
        headers=admin.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Rhythm Quiz"
    assert body["max_attempts"] == 2
    assert len(db.rows("quizzes")) == 1


def test_non_admin_cannot_create_a_quiz(client, mentor, seed):
    lesson = _lesson(seed)

    response = client.post(
        "/api/v1/admin/quizzes",
        json={"lesson_id": lesson["id"], "title": "Sneaky Quiz", "questions": []},
        headers=mentor.headers,
    )

    assert response.status_code == 403


def test_admin_updates_a_quiz(client, admin, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"], title="Original Title")

    response = client.patch(
        f"/api/v1/admin/quizzes/{quiz['id']}",
        json={"title": "Updated Title"},
        headers=admin.headers,
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Updated Title"


def test_admin_deletes_a_quiz(client, db, admin, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])

    response = client.delete(f"/api/v1/admin/quizzes/{quiz['id']}", headers=admin.headers)

    assert response.status_code == 204
    assert db.rows("quizzes") == []


def test_student_lists_quizzes_for_a_lesson(client, student, seed):
    lesson = _lesson(seed)
    seed.quiz(lesson["id"], title="Rhythm Quiz")

    response = client.get(f"/api/v1/quizzes/lesson/{lesson['id']}", headers=student.headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["title"] == "Rhythm Quiz"


def test_student_starts_and_submits_a_quiz(client, db, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])

    start_response = client.post(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=student.headers)
    assert start_response.status_code == 201
    started = start_response.json()
    assert started["attempt_number"] == 1
    assert started["status"] == "in_progress"
    assert started["student_id"] == student.id
    assert started["deadline_at"] is None  # untimed quiz

    submit_response = client.patch(
        f"/api/v1/quizzes/attempts/{started['id']}/submit",
        json={"answers": {"q1": "answer"}},
        headers=student.headers,
    )
    assert submit_response.status_code == 200
    body = submit_response.json()
    assert body["status"] == "submitted"
    assert body["answers"] == {"q1": "answer"}
    assert len(db.rows("quiz_submissions")) == 1


def test_starting_an_attempt_resumes_an_existing_in_progress_one(client, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])

    first = client.post(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=student.headers).json()
    second = client.post(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=student.headers).json()

    assert second["id"] == first["id"]


def test_submitting_someone_elses_attempt_returns_403(client, student, seed, make_user):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    other_student = make_user("student")
    other_attempt = client.post(
        f"/api/v1/quizzes/{quiz['id']}/attempts", headers=other_student.headers
    ).json()

    response = client.patch(
        f"/api/v1/quizzes/attempts/{other_attempt['id']}/submit",
        json={"answers": {"q1": "answer"}},
        headers=student.headers,
    )

    assert response.status_code == 403


def test_submitting_an_already_submitted_attempt_returns_409(client, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    attempt = client.post(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=student.headers).json()
    client.patch(
        f"/api/v1/quizzes/attempts/{attempt['id']}/submit",
        json={"answers": {"q1": "answer"}},
        headers=student.headers,
    )

    response = client.patch(
        f"/api/v1/quizzes/attempts/{attempt['id']}/submit",
        json={"answers": {"q1": "changed"}},
        headers=student.headers,
    )

    assert response.status_code == 409


def test_starting_when_max_attempts_is_one_returns_409(client, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"], max_attempts=1)
    seed.quiz_submission(quiz["id"], student.id, attempt_number=1)  # already-finalized attempt

    response = client.post(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=student.headers)

    assert response.status_code == 409


def test_starting_when_max_attempts_is_two_succeeds(client, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"], max_attempts=2)
    seed.quiz_submission(quiz["id"], student.id, attempt_number=1)

    response = client.post(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=student.headers)

    assert response.status_code == 201
    assert response.json()["attempt_number"] == 2


def test_a_pending_in_progress_attempt_does_not_count_against_max_attempts(client, student, seed):
    """An attempt that's still in_progress hasn't used up a retake yet — only
    finalized (submitted/graded/expired) attempts count."""
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"], max_attempts=1)
    seed.quiz_submission(quiz["id"], student.id, attempt_number=1, status="in_progress")

    response = client.post(f"/api/v1/quizzes/{quiz['id']}/attempts", headers=student.headers)

    assert response.status_code == 201


def test_timed_quiz_attempt_has_a_deadline(client, db, student, seed):
    lesson = _lesson(seed)
    quiz_row = seed.quiz(lesson["id"], title="Timed Quiz")
    db.rows("quizzes")[0]["time_limit_minutes"] = 10

    response = client.post(f"/api/v1/quizzes/{quiz_row['id']}/attempts", headers=student.headers)

    assert response.status_code == 201
    body = response.json()
    assert body["deadline_at"] is not None
    assert body["started_at"] is not None


def test_admin_expiry_job_expires_past_deadline_in_progress_attempts(client, db, admin, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    past = seed.quiz_submission(
        quiz["id"],
        student.id,
        status="in_progress",
        started_at="2020-01-01T00:00:00+00:00",
        deadline_at="2020-01-01T00:10:00+00:00",
    )
    future = seed.quiz_submission(
        quiz["id"],
        student.id,
        attempt_number=2,
        status="in_progress",
        started_at="2099-01-01T00:00:00+00:00",
        deadline_at="2099-01-01T00:10:00+00:00",
    )
    untimed = seed.quiz_submission(
        quiz["id"], student.id, attempt_number=3, status="in_progress", started_at=None, deadline_at=None
    )

    response = client.post("/api/v1/admin/jobs/quiz-expiry", headers=admin.headers)

    assert response.status_code == 200
    assert response.json()["expired"] == 1
    rows_by_id = {row["id"]: row for row in db.rows("quiz_submissions")}
    assert rows_by_id[past["id"]]["status"] == "expired"
    assert rows_by_id[future["id"]]["status"] == "in_progress"
    assert rows_by_id[untimed["id"]]["status"] == "in_progress"


def test_expiry_sweep_never_touches_answers(client, db, admin, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    seed.quiz_submission(
        quiz["id"],
        student.id,
        status="in_progress",
        started_at="2020-01-01T00:00:00+00:00",
        deadline_at="2020-01-01T00:10:00+00:00",
        answers={},
    )

    client.post("/api/v1/admin/jobs/quiz-expiry", headers=admin.headers)

    assert db.rows("quiz_submissions")[0]["answers"] == {}


def test_non_admin_cannot_run_the_expiry_job(client, mentor):
    response = client.post("/api/v1/admin/jobs/quiz-expiry", headers=mentor.headers)

    assert response.status_code == 403


def test_mentor_sees_submission_in_queue_only_for_linked_students(
    client, seed, mentor, student, make_user
):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    seed.mentor_link(mentor.id, student.id)
    seed.quiz_submission(quiz["id"], student.id)

    unlinked_student = make_user("student")
    seed.quiz_submission(quiz["id"], unlinked_student.id)

    response = client.get("/api/v1/mentor/submissions", headers=mentor.headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["student_id"] == student.id


def test_mentor_grades_a_submission(client, db, seed, mentor, student):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    seed.mentor_link(mentor.id, student.id)
    submission = seed.quiz_submission(quiz["id"], student.id)

    response = client.post(
        f"/api/v1/mentor/submissions/{submission['id']}/grade",
        json={"score": 8.5, "feedback": "Great work"},
        headers=mentor.headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["score"] == 8.5
    assert body["feedback"] == "Great work"
    assert body["status"] == "graded"
    assert body["graded_by"] == mentor.id

    notifications = db.rows("notifications")
    assert len(notifications) == 1
    assert notifications[0]["user_id"] == student.id
    assert notifications[0]["event_type"] == "quiz_graded"


def test_mentor_cannot_grade_an_unlinked_students_submission(client, seed, mentor, student):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    submission = seed.quiz_submission(quiz["id"], student.id)

    response = client.post(
        f"/api/v1/mentor/submissions/{submission['id']}/grade",
        json={"score": 5.0},
        headers=mentor.headers,
    )

    assert response.status_code == 403


def test_student_sees_own_grade_history(client, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    seed.quiz_submission(quiz["id"], student.id, attempt_number=1, status="graded", score=6.0)
    seed.quiz_submission(quiz["id"], student.id, attempt_number=2)

    response = client.get("/api/v1/quizzes/submissions/me", headers=student.headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 2


def test_parent_sees_linked_students_latest_quiz_grades(client, seed, parent, student):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    seed.parent_link(parent.id, student.id)
    seed.quiz_submission(quiz["id"], student.id, attempt_number=1, status="graded", score=6.0)
    seed.quiz_submission(quiz["id"], student.id, attempt_number=2, status="graded", score=9.0)

    response = client.get(f"/api/v1/parent/students/{student.id}/quizzes", headers=parent.headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    assert body[0]["attempt_number"] == 2
    assert body[0]["score"] == 9.0


def test_parent_cannot_see_an_unlinked_students_quiz_grades(client, seed, parent, student):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    seed.quiz_submission(quiz["id"], student.id)

    response = client.get(f"/api/v1/parent/students/{student.id}/quizzes", headers=parent.headers)

    assert response.status_code == 403


def test_non_admin_cannot_list_quizzes_via_admin_route(client, mentor, seed):
    lesson = _lesson(seed)
    seed.quiz(lesson["id"])

    response = client.get("/api/v1/admin/quizzes", headers=mentor.headers)

    assert response.status_code == 403
