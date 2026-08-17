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


def test_student_submits_a_quiz(client, db, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])

    response = client.post(
        f"/api/v1/quizzes/{quiz['id']}/submissions",
        json={"answers": {"q1": "answer"}},
        headers=student.headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["attempt_number"] == 1
    assert body["status"] == "submitted"
    assert body["student_id"] == student.id
    assert len(db.rows("quiz_submissions")) == 1


def test_student_id_is_forced_from_token_not_body(client, student, seed, make_user):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"])
    other_student = make_user("student")

    response = client.post(
        f"/api/v1/quizzes/{quiz['id']}/submissions",
        json={"answers": {"q1": "answer"}, "student_id": other_student.id},
        headers=student.headers,
    )

    assert response.status_code == 201
    assert response.json()["student_id"] == student.id


def test_second_submission_when_max_attempts_is_one_returns_409(client, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"], max_attempts=1)
    seed.quiz_submission(quiz["id"], student.id, attempt_number=1)

    response = client.post(
        f"/api/v1/quizzes/{quiz['id']}/submissions",
        json={"answers": {"q1": "answer"}},
        headers=student.headers,
    )

    assert response.status_code == 409


def test_second_submission_when_max_attempts_is_two_succeeds(client, student, seed):
    lesson = _lesson(seed)
    quiz = seed.quiz(lesson["id"], max_attempts=2)
    seed.quiz_submission(quiz["id"], student.id, attempt_number=1)

    response = client.post(
        f"/api/v1/quizzes/{quiz['id']}/submissions",
        json={"answers": {"q1": "answer"}},
        headers=student.headers,
    )

    assert response.status_code == 201
    assert response.json()["attempt_number"] == 2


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
